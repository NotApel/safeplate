import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateTracePreferenceSchema } from "@/lib/validators/profile";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [profileRes, allergensRes, userAllergensRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, email, full_name, trace_preference")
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

  if (profileRes.error || allergensRes.error || userAllergensRes.error) {
    return NextResponse.json(
      { error: "Failed to load allergy profile" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    profile: profileRes.data,
    allergens: allergensRes.data,
    userAllergens: userAllergensRes.data,
  });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateTracePreferenceSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({
      trace_preference: parsed.data.tracePreference,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id)
    .select("id, trace_preference")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Failed to update trace preference" },
      { status: 500 }
    );
  }

  return NextResponse.json({ profile: data });
}
