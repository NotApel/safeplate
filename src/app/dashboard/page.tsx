import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Camera, ShieldCheck, UserCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { VerdictBadge } from "@/lib/verdict";
import { getUserAllergenNames } from "@/services/server/allergens";
import { loadUserScans } from "@/services/server/scans";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [allergenNames, recentScans] = await Promise.all([
    getUserAllergenNames(supabase, user.id),
    loadUserScans(supabase, user.id, 5),
  ]);

  const rawName =
    (user.user_metadata?.full_name as string | undefined) ??
    (user.user_metadata?.name as string | undefined);
  const firstName = rawName?.trim().split(/\s+/)[0] || undefined;

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {firstName ? `Welcome back, ${firstName}` : "Welcome to SafePlate"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Scan a label to check it against your allergy profile.
          </p>
        </div>

        {/* Quick Scan Hero */}
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex flex-col items-start gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-heading text-lg font-semibold text-foreground">
                Point. Scan. Know.
              </p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Photograph or paste any ingredient label — SafePlate checks it
                against your allergens, hidden derivatives, and trace warnings.
              </p>
            </div>
            <Link
              href="/scan"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-primary px-6 text-base font-semibold text-primary-foreground shadow-sm hover:bg-primary/80"
            >
              <Camera className="h-5 w-5" aria-hidden="true" />
              Scan a Label
            </Link>
          </CardContent>
        </Card>

        {/* Active Allergens Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
              Your Protection
            </CardTitle>
            <CardDescription>
              {allergenNames.length > 0
                ? `${allergenNames.length} allergen${allergenNames.length === 1 ? "" : "s"} actively tracked`
                : "No allergens tracked yet"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {allergenNames.length === 0 ? (
              <div className="flex flex-col items-start gap-3 rounded-xl border border-status-caution/30 bg-status-caution-bg/40 p-4">
                <p className="text-sm text-foreground">
                  Your profile is empty — scans cannot be verified without at
                  least one allergen.
                </p>
                <Link
                  href="/profile"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/80"
                >
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                  Set up your allergy profile
                </Link>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {allergenNames.map((name) => (
                  <span
                    key={name}
                    className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-sm font-medium text-foreground"
                  >
                    {name}
                  </span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Scans */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Scans</CardTitle>
            <CardDescription>Your last {recentScans.length} label checks</CardDescription>
          </CardHeader>
          <CardContent>
            {recentScans.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No scans yet — your private scan history will appear here.
              </p>
            ) : (
              <ul className="space-y-2">
                {recentScans.map((scan) => (
                  <li key={scan.id}>
                    <Link
                      href={`/scan/${scan.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3 transition-colors hover:bg-muted"
                    >
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                        {scan.product_name || "Scanned Label"}
                      </span>
                      <VerdictBadge verdict={scan.verdict} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
