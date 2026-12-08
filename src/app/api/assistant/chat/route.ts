import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { GoogleGenAI } from "@google/genai";
import {
  buildUserAllergyProfileContext,
  type AssistantUserAllergenRow,
} from "@/services/server/assistant-context";
import { loadScanWithFlags, normalizeFlags } from "@/services/server/scans";

const chatMessageSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(2000, "Message is too long"),
  scanId: z.string().uuid("Invalid scan ID").optional(),
});

const CHAT_HISTORY_LIMIT = 10;

function buildFallbackAnswer(
  message: string,
  scanContext: string | null
): string {
  if (scanContext) {
    return "I could not reach the AI service right now, but the deterministic scan verdict above is final and unaffected. For safety, treat any AVOID or CAUTION result exactly as shown, and re-check the physical label. Please try asking again in a moment.";
  }
  return "I could not reach the AI service right now. Please try asking again in a moment. If your question is about a specific product, scanning its label will give you a deterministic allergen check that does not depend on the AI.";
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = chatMessageSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  // Load authoritative scan context server-side (never trust client verdicts)
  let scanContext: string | null = null;
  let scanId: string | null = null;

  if (parsed.data.scanId) {
    const scan = await loadScanWithFlags(
      supabase,
      user.id,
      parsed.data.scanId
    );

    if (scan) {
      scanId = scan.id;

      const flagLines = normalizeFlags(scan.scan_flags)
        .map(
          (f) =>
            `- "${f.matched_term}" → ${f.allergen_name} (${f.match_type}, ${f.severity})`
        )
        .join("\n");

      scanContext = [
        `Product: ${scan.product_name || "Unnamed label"}`,
        `Locked Verdict: ${scan.verdict}`,
        flagLines ? `Matched Flags:\n${flagLines}` : "Matched Flags: None",
        `Ingredient Text: ${scan.raw_ocr_text ?? "(none)"}`,
      ].join("\n");
    }
  }

  // Load user allergy profile and recent chat history in parallel
  const [profileRes, userAllergensRes, historyRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("trace_preference")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("user_allergens")
      .select("custom_name, severity, avoid_traces, allergens(name, slug)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("chat_messages")
      .select("role, content")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(CHAT_HISTORY_LIMIT),
  ]);

  const tracePreference =
    profileRes.data?.trace_preference === "avoid" ? "avoid" : "caution";
  const profileContext = buildUserAllergyProfileContext({
    tracePreference,
    userAllergens: (userAllergensRes.data ?? []) as AssistantUserAllergenRow[],
  });

  const historyMessages = (
    (historyRes.data ?? []) as { role: string; content: string }[]
  )
    .slice()
    .reverse()
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  // Persist the user's message
  await supabase.from("chat_messages").insert({
    user_id: user.id,
    scan_id: scanId,
    role: "user",
    content: parsed.data.message,
  });

  // Generate the assistant reply with the strict safety guardrail
  const apiKey = process.env.GEMINI_API_KEY;
  let reply: string;

  if (!apiKey) {
    reply = buildFallbackAnswer(parsed.data.message, scanContext);
  } else {
    const ai = new GoogleGenAI({ apiKey });

    const systemInstruction = [
      "You are the SafePlate AI Assistant, a food-ingredient and allergy-safety helper.",
      "You HAVE direct access to the user's SafePlate allergy profile provided below. Use it to answer questions about their tracked allergens, trace preferences, and how specific ingredients or hidden derivatives relate to their profile.",
      "SAFETY RULES (absolute, non-negotiable):",
      "- The deterministic allergen engine's verdict is FINAL. You must NEVER contradict, downgrade, soften, or override it. Never tell the user an AVOID or CAUTION product is safe.",
      "- You may explain ingredients, clarify what matched and why, and suggest questions to ask their clinician — but you cannot issue your own 'safe' verdict.",
      "- If scan context is provided, every answer must be consistent with its verdict.",
      "- Always recommend checking the physical package and consulting a clinician for medical decisions.",
      "STYLE: plain, beginner-friendly language, 2-5 short sentences. Explain technical ingredient names simply.",
      "",
      profileContext,
    ].join("\n");

    const contents = [
      ...(scanContext
        ? [
            {
              role: "user" as const,
              parts: [{ text: `[Scan context — authoritative, use this]:\n${scanContext}` }],
            },
            {
              role: "model" as const,
              parts: [
                {
                  text: "Understood. I will answer consistently with the locked scan verdict and never override it.",
                },
              ],
            },
          ]
        : []),
      ...historyMessages,
      { role: "user" as const, parts: [{ text: parsed.data.message }] },
    ];

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents,
        config: {
          systemInstruction,
          temperature: 0.3,
          maxOutputTokens: 500,
        },
      });
      reply =
        response.text?.trim() ||
        buildFallbackAnswer(parsed.data.message, scanContext);
    } catch {
      reply = buildFallbackAnswer(parsed.data.message, scanContext);
    }
  }

  // Persist the assistant reply
  await supabase.from("chat_messages").insert({
    user_id: user.id,
    scan_id: scanId,
    role: "assistant",
    content: reply,
  });

  return NextResponse.json({ reply }, { status: 201 });
}

export async function DELETE() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase
    .from("chat_messages")
    .delete()
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to clear chat history" },
      { status: 500 }
    );
  }

  return NextResponse.json({ cleared: true });
}
