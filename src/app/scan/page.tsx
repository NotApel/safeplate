import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { ScannerWorkspace } from "@/components/scan/scanner-workspace";

export default function ScanPage() {
  return (
    <Suspense fallback={null}>
      <ScanContent />
    </Suspense>
  );
}

async function ScanContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Scan Ingredient Label
          </h1>
          <p className="text-sm text-muted-foreground">
            Take a photo, upload an image, or paste the ingredients list to
            check against your allergy profile.
          </p>
        </div>

        <ScannerWorkspace />
      </div>
    </AppShell>
  );
}
