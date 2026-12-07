import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const filter = searchParams.get("filter") ?? "all";
  const search = (searchParams.get("q") ?? "").trim().toLowerCase();

  const VALID_FILTERS = ["all", "SAFE", "CAUTION", "AVOID", "UNABLE_TO_VERIFY"];
  if (!VALID_FILTERS.includes(filter)) {
    return NextResponse.json({ error: "Invalid filter" }, { status: 400 });
  }

  let query = supabase
    .from("scans")
    .select(
      "id, product_name, verdict, ocr_confidence, created_at, scan_flags(matched_term, allergen_name, match_type, severity)"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (filter !== "all") {
    query = query.eq("verdict", filter);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json(
      { error: "Failed to load scan history" },
      { status: 500 }
    );
  }

  let scans = data ?? [];

  if (search) {
    scans = scans.filter((scan) => {
      const nameMatch = (scan.product_name ?? "")
        .toLowerCase()
        .includes(search);
      const textMatch = false;
      const flags = Array.isArray(scan.scan_flags)
        ? scan.scan_flags
        : scan.scan_flags
          ? [scan.scan_flags]
          : [];
      const flagMatch = flags.some(
        (f) =>
          (f.matched_term ?? "").toLowerCase().includes(search) ||
          (f.allergen_name ?? "").toLowerCase().includes(search)
      );
      void textMatch;
      return nameMatch || flagMatch;
    });
  }

  return NextResponse.json({ scans });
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
