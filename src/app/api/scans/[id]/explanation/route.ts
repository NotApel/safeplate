import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateScanExplanation } from "@/services/server/gemini-explainer";
import { loadScanWithFlags } from "@/services/server/scans";
import { analyzeIngredients } from "@/core/allergen-engine/engine";
import { getUserAllergenRules } from "@/services/server/allergens";
import { UUID_PATTERN } from "@/lib/utils";
import type { AnalysisResult } from "@/core/allergen-engine/types";

/**
 * Serves the AI explanation for a scan. The analyze route kicks off the
 * explanation in the background (after()), so this endpoint usually finds it
 * already stored. If the background task is still running or was cut off,
 * the explanation is generated here on demand.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json({ error: "Invalid scan ID" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const scan = await loadScanWithFlags(supabase, user.id, id);

  if (!scan) {
    return NextResponse.json({ error: "Scan not found" }, { status: 404 });
  }

  // Already generated (by the background task or an earlier request)
  if (scan.ai_explanation) {
    return NextResponse.json({ explanation: scan.ai_explanation });
  }

  // Lazily regenerate: rebuild the deterministic analysis from the stored
  // scan so the explainer gets the same locked verdict it was built with.
  const [rules, profileRes] = await Promise.all([
    getUserAllergenRules(supabase, user.id),
    supabase
      .from("profiles")
      .select("trace_preference")
      .eq("id", user.id)
      .single(),
  ]);

  const tracePreference =
    profileRes.data?.trace_preference === "avoid" ? "avoid" : "caution";

  const analysis: AnalysisResult = analyzeIngredients({
    ingredientsText: scan.raw_ocr_text ?? "",
    // Persisted scans already passed the OCR gate; the stored verdict is final
    isOcrReliable: true,
    userAllergens: rules,
    tracePreference,
  });

  const explanation = await generateScanExplanation({
    productName: scan.product_name ?? "",
    ingredientsText: scan.raw_ocr_text ?? "",
    analysis,
  });

  await supabase
    .from("scans")
    .update({ ai_explanation: explanation })
    .eq("id", scan.id);

  return NextResponse.json({ explanation });
}
