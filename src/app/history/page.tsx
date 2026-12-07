import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import {
  HistoryList,
  type HistoryScan,
} from "@/components/history/history-list";

export default function HistoryPage() {
  return (
    <Suspense fallback={null}>
      <HistoryContent />
    </Suspense>
  );
}

async function HistoryContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data } = await supabase
    .from("scans")
    .select(
      "id, product_name, verdict, ocr_confidence, created_at, scan_flags(matched_term, allergen_name, match_type, severity)"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Scan History</h1>
          <p className="text-sm text-muted-foreground">
            Review your past ingredient checks, filter by verdict, and manage
            your records.
          </p>
        </div>

        <HistoryList initialScans={(data ?? []) as HistoryScan[]} />
      </div>
    </AppShell>
  );
}
