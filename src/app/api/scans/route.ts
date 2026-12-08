import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { loadUserScans, type ScanRow } from "@/services/server/scans";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const scans = await loadUserScans(supabase, user.id);

  return NextResponse.json({ scans: scans as ScanRow[] });
}

export async function DELETE() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase
    .from("scans")
    .delete()
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to clear scan history" },
      { status: 500 }
    );
  }

  return NextResponse.json({ cleared: true });
}
