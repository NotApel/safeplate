export interface AssistantUserAllergenRow {
  custom_name: string | null;
  severity: string | null;
  avoid_traces: boolean | null;
  allergens:
    | { name: string; slug: string }
    | { name: string; slug: string }[]
    | null;
}

export function buildUserAllergyProfileContext({
  tracePreference,
  userAllergens,
}: {
  tracePreference: "caution" | "avoid";
  userAllergens: AssistantUserAllergenRow[];
}): string {
  const items: string[] = [];

  for (const row of userAllergens) {
    const customName = row.custom_name?.trim();
    let name: string | undefined;
    let isCustom = false;

    if (customName) {
      name = customName;
      isCustom = true;
    } else if (row.allergens) {
      const allergen = Array.isArray(row.allergens)
        ? row.allergens[0]
        : row.allergens;
      const trimmedName = allergen?.name?.trim();
      if (trimmedName) {
        name = trimmedName;
      }
    }

    if (!name) {
      continue;
    }

    const severity = row.severity?.trim() || "strict";
    const avoidTraces = row.avoid_traces ?? true;
    items.push(
      `  - ${name}${isCustom ? " (custom)" : ""} — severity: ${severity}, avoid traces: ${avoidTraces ? "yes" : "no"}`
    );
  }

  const lines = [
    "USER ALLERGY PROFILE (authoritative, loaded from the user's SafePlate account):",
    `- Trace / cross-contact preference: ${
      tracePreference === "avoid"
        ? "avoid (treat facility/trace warnings as AVOID)"
        : "caution (treat facility/trace warnings as CAUTION)"
    }`,
  ];

  if (items.length === 0) {
    lines.push(
      "- Tracked allergens: None configured yet. (If the user asks about their allergens, let them know their Allergy Profile is currently empty and they can add allergens on the Allergy Profile page.)"
    );
  } else {
    lines.push("- Tracked allergens:", ...items);
  }

  return lines.join("\n");
}
