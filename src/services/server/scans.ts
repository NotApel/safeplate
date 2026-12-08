import type { SupabaseClient } from "@supabase/supabase-js";

export interface ScanFlagRow {
  matched_term: string;
  allergen_name: string;
  match_type: "direct" | "synonym" | "trace" | "custom";
  severity: "AVOID" | "CAUTION";
}

export interface ScanRow {
  id: string;
  user_id: string;
  product_name: string | null;
  raw_ocr_text: string | null;
  verdict: string;
  ai_explanation: string | null;
  ocr_confidence: number | null;
  created_at: string;
  /** Normalized to an array by loadUserScans/loadScanWithFlags. */
  scan_flags?: ScanFlagRow[];
}

export const SCAN_LIST_SELECT =
  "id, product_name, verdict, ocr_confidence, created_at, scan_flags(matched_term, allergen_name, match_type, severity)";

export function normalizeFlags(
  scan_flags: ScanFlagRow[] | ScanFlagRow | null | undefined
): ScanFlagRow[] {
  if (Array.isArray(scan_flags)) return scan_flags;
  if (scan_flags) return [scan_flags];
  return [];
}

export async function loadUserScans(
  supabase: SupabaseClient,
  userId: string,
  limit = 100
): Promise<ScanRow[]> {
  const { data, error } = await supabase
    .from("scans")
    .select(SCAN_LIST_SELECT)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return (data as ScanRow[]).map((scan) => ({
    ...scan,
    scan_flags: normalizeFlags(scan.scan_flags),
  }));
}

export async function loadScanWithFlags(
  supabase: SupabaseClient,
  userId: string,
  scanId: string
): Promise<ScanRow | null> {
  const { data: scan } = await supabase
    .from("scans")
    .select(
      "id, user_id, product_name, raw_ocr_text, verdict, ai_explanation, ocr_confidence, created_at"
    )
    .eq("id", scanId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!scan) return null;

  const scanRow = scan as ScanRow;
  const { data: flags } = await supabase
    .from("scan_flags")
    .select("matched_term, allergen_name, match_type, severity")
    .eq("scan_id", scanRow.id)
    .order("created_at", { ascending: true });

  return {
    ...scanRow,
    scan_flags: (flags ?? []) as ScanFlagRow[],
  };
}
