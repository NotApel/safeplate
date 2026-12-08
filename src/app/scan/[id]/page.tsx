import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import {
  ScanResultView,
  type ScanFlag,
} from "@/components/scan/scan-result-view";
import { loadScanWithFlags, normalizeFlags } from "@/services/server/scans";
import { isVerdict } from "@/lib/verdict";
import { UUID_PATTERN } from "@/lib/utils";
import type { Verdict } from "@/core/allergen-engine/types";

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

async function ScanResultContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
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

  const scan = await loadScanWithFlags(supabase, user.id, id);

  if (!scan) {
    notFound();
  }

  // Guard against a corrupted verdict value crashing the result view
  const verdict: Verdict = isVerdict(scan.verdict)
    ? scan.verdict
    : "UNABLE_TO_VERIFY";

  const flags = normalizeFlags(scan.scan_flags).map((flag) => ({
    matchedTerm: flag.matched_term,
    allergenName: flag.allergen_name,
    matchType: flag.match_type,
    severity: flag.severity,
  }));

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
          scanId={scan.id}
          verdict={verdict}
          productName={scan.product_name ?? ""}
          ingredientsText={scan.raw_ocr_text ?? ""}
          aiExplanation={scan.ai_explanation}
          flags={flags as ScanFlag[]}
          ocrConfidence={
            scan.ocr_confidence !== null ? Number(scan.ocr_confidence) : null
          }
          createdAt={scan.created_at}
        />
      </div>
    </AppShell>
  );
}
