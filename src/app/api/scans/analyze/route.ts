import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { analyzeScanSchema } from "@/lib/validators/scan";
import { analyzeIngredients } from "@/core/allergen-engine/engine";
import type { UserAllergenRule } from "@/core/allergen-engine/types";
import { generateScanExplanation } from "@/services/server/gemini-explainer";

interface JoinedAllergenRow {
  custom_name: string | null;
  allergens: { name: string; slug: string } | { name: string; slug: string }[] | null;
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
  const parsed = analyzeScanSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid scan input" },
      { status: 400 }
    );
  }

  // Load the user's authoritative profile & allergens from Supabase
  const [profileRes, userAllergensRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("trace_preference")
      .eq("id", user.id)
      .single(),
    supabase
      .from("user_allergens")
      .select("custom_name, allergens(name, slug)")
      .eq("user_id", user.id),
  ]);

  if (profileRes.error || userAllergensRes.error) {
    return NextResponse.json(
      { error: "Failed to load your allergy profile" },
      { status: 500 }
    );
  }

  const tracePreference =
    profileRes.data?.trace_preference === "avoid" ? "avoid" : "caution";

  const rules: UserAllergenRule[] = [];
  for (const row of (userAllergensRes.data ?? []) as JoinedAllergenRow[]) {
    if (row.custom_name) {
      rules.push({ name: row.custom_name, isCustom: true });
    } else if (row.allergens) {
      const allergen = Array.isArray(row.allergens) ? row.allergens[0] : row.allergens;
      if (allergen) {
        rules.push({ name: allergen.name, slug: allergen.slug, isCustom: false });
      }
    }
  }

  // 1. Run the deterministic engine (source of truth)
  const analysis = analyzeIngredients({
    ingredientsText: parsed.data.ingredientsText,
    isOcrReliable: parsed.data.isOcrReliable,
    ocrFailureReasons: parsed.data.ocrFailureReasons,
    userAllergens: rules,
    tracePreference,
  });

  // 2. Generate AI explanation (never overrides verdict)
  const aiExplanation = await generateScanExplanation({
    productName: parsed.data.productName,
    ingredientsText: parsed.data.ingredientsText,
    analysis,
  });

  // 3. Persist scan to Supabase
  const { data: savedScan, error: scanError } = await supabase
    .from("scans")
    .insert({
      user_id: user.id,
      product_name: parsed.data.productName || "Scanned Label",
      raw_ocr_text: parsed.data.ingredientsText,
      cleaned_ingredients_text: parsed.data.ingredientsText,
      verdict: analysis.verdict,
      ai_explanation: aiExplanation,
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

  return NextResponse.json(
    {
      scanId: savedScan.id,
      analysis,
      aiExplanation,
    },
    { status: 201 }
  );
}