import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserAllergenRule } from "@/core/allergen-engine/types";

interface JoinedAllergenRow {
  custom_name: string | null;
  allergens: { name: string; slug: string } | { name: string; slug: string }[] | null;
}

export async function getUserAllergenRules(
  supabase: SupabaseClient,
  userId: string
): Promise<UserAllergenRule[]> {
  const { data, error } = await supabase
    .from("user_allergens")
    .select("custom_name, allergens(name, slug)")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error || !data) return [];

  const rules: UserAllergenRule[] = [];
  for (const row of data as JoinedAllergenRow[]) {
    if (row.custom_name) {
      rules.push({ name: row.custom_name, isCustom: true });
    } else if (row.allergens) {
      const allergen = Array.isArray(row.allergens)
        ? row.allergens[0]
        : row.allergens;
      if (allergen) {
        rules.push({
          name: allergen.name,
          slug: allergen.slug,
          isCustom: false,
        });
      }
    }
  }

  return rules;
}

export async function getUserAllergenNames(
  supabase: SupabaseClient,
  userId: string
): Promise<string[]> {
  const rules = await getUserAllergenRules(supabase, userId);
  return rules.map((rule) => rule.name);
}
