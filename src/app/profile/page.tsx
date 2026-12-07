import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { AllergenProfileManager } from "@/components/profile/allergen-profile-manager";

export default function ProfilePage() {
  return (
    <Suspense fallback={null}>
      <ProfileContent />
    </Suspense>
  );
}

async function ProfileContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [profileRes, allergensRes, userAllergensRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("trace_preference")
      .eq("id", user.id)
      .single(),
    supabase
      .from("allergens")
      .select("id, name, slug, category")
      .order("name", { ascending: true }),
    supabase
      .from("user_allergens")
      .select("id, allergen_id, custom_name, severity, avoid_traces")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
  ]);

  const tracePreference =
    profileRes.data?.trace_preference === "avoid" ? "avoid" : "caution";

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Allergy Profile</h1>
          <p className="text-sm text-muted-foreground">
            Keep your allergens up to date before scanning food labels.
          </p>
        </div>

        <AllergenProfileManager
          initialTracePreference={tracePreference}
          allergens={allergensRes.data ?? []}
          initialUserAllergens={userAllergensRes.data ?? []}
        />
      </div>
    </AppShell>
  );
}
