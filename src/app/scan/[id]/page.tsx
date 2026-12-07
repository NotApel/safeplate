import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import {
  ScanResultView,
  type ScanFlag,
} from "@/components/scan/scan-result-view";
import type { Verdict } from "@/core/allergen-engine/types";

interface ScanRow {
  id: string;
  user_id: string;
  product_name: string | null;
  raw_ocr_text: string | null;
  verdict: string;
  ai_explanation: string | null;
  ocr_confidence: number | null;
  created_at: string;
}

interface ScanFlagRow {
  matched_term: string;
  allergen_name: string;
  match_type: "direct" | "synonym" | "trace" | "custom";
  severity: "AVOID" | "CAUTION";
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function ScanResultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <ScanResultContent params={params} />
    </Suspense>
  );
}

async function ScanResultContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;

  if (!UUID_PATTERN.test(id)) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: scan, error } = await supabase
    .from("scans")
    .select(
      "id, user_id, product_name, raw_ocr_text, verdict, ai_explanation, ocr_confidence, created_at"
    )
    .eq("id", id)
    .single();

  if (error || !scan || scan.user_id !== user.id) {
    notFound();
  }

  const scanRow = scan as ScanRow;
  const { data: flags } = await supabase
    .from("scan_flags")
    .select("matched_term, allergen_name, match_type, severity")
    .eq("scan_id", scanRow.id)
    .order("created_at", { ascending: true });

  const flagRows: ScanFlag[] = (flags ?? []).map((row) => {
    const flag = row as ScanFlagRow;
    return {
      matchedTerm: flag.matched_term,
      allergenName: flag.allergen_name,
      matchType: flag.match_type,
      severity: flag.severity,
    };
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Scan Result</h1>
          <p className="text-sm text-muted-foreground">
            Deterministic allergen check for this label.
          </p>
        </div>

        <ScanResultView
          scanId={scanRow.id}
          verdict={scanRow.verdict as Verdict}
          productName={scanRow.product_name ?? ""}
          ingredientsText={scanRow.raw_ocr_text ?? ""}
          aiExplanation={scanRow.ai_explanation}
          flags={flagRows}
          ocrConfidence={
            scanRow.ocr_confidence !== null
              ? Number(scanRow.ocr_confidence)
              : null
          }
          createdAt={scanRow.created_at}
        />
      </div>
    </AppShell>
  );
}
