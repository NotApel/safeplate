import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  addCustomAllergenSchema,
  deleteUserAllergenSchema,
  toggleAllergenSchema,
} from "@/lib/validators/profile";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);

  // Branch 1: Toggle a standard allergen
  if (body && "allergenId" in body) {
    const parsed = toggleAllergenSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid allergen data" },
        { status: 400 }
      );
    }

    if (parsed.data.enabled) {
      const { data, error } = await supabase
        .from("user_allergens")
        .upsert(
          {
            user_id: user.id,
            allergen_id: parsed.data.allergenId,
            severity: "strict",
            avoid_traces: true,
          },
          { onConflict: "user_id,allergen_id" }
        )
        .select("id, allergen_id, custom_name, severity, avoid_traces")
        .single();

      if (error) {
        return NextResponse.json(
          { error: "Failed to enable allergen" },
          { status: 500 }
        );
      }
      return NextResponse.json({ userAllergen: data }, { status: 201 });
    } else {
      const { error } = await supabase
        .from("user_allergens")
        .delete()
        .eq("user_id", user.id)
        .eq("allergen_id", parsed.data.allergenId);

      if (error) {
        return NextResponse.json(
          { error: "Failed to disable allergen" },
          { status: 500 }
        );
      }
      return NextResponse.json({ removed: true });
    }
  }

  // Branch 2: Add a custom allergen
  const parsedCustom = addCustomAllergenSchema.safeParse(body);
  if (!parsedCustom.success) {
    return NextResponse.json(
      {
        error:
          parsedCustom.error.issues[0]?.message ?? "Invalid custom allergen",
      },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("user_allergens")
    .insert({
      user_id: user.id,
      custom_name: parsedCustom.data.customName,
      severity: "strict",
      avoid_traces: true,
    })
    .select("id, allergen_id, custom_name, severity, avoid_traces")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Failed to add custom allergen" },
      { status: 500 }
    );
  }

  return NextResponse.json({ userAllergen: data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = deleteUserAllergenSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid ID" },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("user_allergens")
    .delete()
    .eq("id", parsed.data.id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to remove allergen" },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
