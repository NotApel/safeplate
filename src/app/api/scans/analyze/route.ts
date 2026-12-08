import { NextResponse, after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { analyzeScanSchema } from "@/lib/validators/scan";
import { analyzeIngredients } from "@/core/allergen-engine/engine";
import { generateScanExplanation } from "@/services/server/gemini-explainer";
import { getUserAllergenRules } from "@/services/server/allergens";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = analyzeScanSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid scan input" },
      { status: 400 }
    );
  }

  // Load the user's authoritative profile & allergens from Supabase
  const [profileRes, rules] = await Promise.all([
    supabase
      .from("profiles")
      .select("trace_preference")
      .eq("id", user.id)
      .single(),
    getUserAllergenRules(supabase, user.id),
  ]);

  if (profileRes.error) {
    return NextResponse.json(
      { error: "Failed to load your allergy profile" },
      { status: 500 }
    );
  }

  const tracePreference =
    profileRes.data?.trace_preference === "avoid" ? "avoid" : "caution";

  // 1. Run the deterministic engine (source of truth) — milliseconds
  const analysis = analyzeIngredients({
    ingredientsText: parsed.data.ingredientsText,
    isOcrReliable: parsed.data.isOcrReliable,
    ocrFailureReasons: parsed.data.ocrFailureReasons,
    userAllergens: rules,
    tracePreference,
  });

  // 2. Persist the scan + flags immediately so the client can navigate now
  const { data: savedScan, error: scanError } = await supabase
    .from("scans")
    .insert({
      user_id: user.id,
      product_name: parsed.data.productName || "Scanned Label",
      raw_ocr_text: parsed.data.ingredientsText,
      cleaned_ingredients_text: parsed.data.ingredientsText,
      verdict: analysis.verdict,
      ai_explanation: null,
      ocr_confidence: parsed.data.ocrConfidence,
    })
    .select("id")
    .single();

  if (scanError || !savedScan) {
    return NextResponse.json(
      { error: "Failed to save scan result" },
      { status: 500 }
    );
  }

  if (analysis.matches.length > 0) {
    await supabase.from("scan_flags").insert(
      analysis.matches.map((m) => ({
        scan_id: savedScan.id,
        matched_term: m.matchedTerm,
        allergen_name: m.allergenName,
        match_type: m.matchType,
        severity: m.severity,
      }))
    );
  }

  // 3. Generate the AI explanation after the response is sent; the result
  // page's explanation endpoint falls back to lazy generation if this
  // background task has not finished (or was cut off) by the time it asks.
  after(async () => {
    const explanation = await generateScanExplanation({
      productName: parsed.data.productName,
      ingredientsText: parsed.data.ingredientsText,
      analysis,
    });
    await supabase
      .from("scans")
      .update({ ai_explanation: explanation })
      .eq("id", savedScan.id);
  });

  return NextResponse.json(
    {
      scanId: savedScan.id,
      analysis,
      aiExplanation: null,
      explanationPending: true,
    },
    { status: 201 }
  );
}
