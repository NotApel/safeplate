import { describe, expect, it } from "vitest";
import { buildUserAllergyProfileContext } from "../assistant-context";

describe("buildUserAllergyProfileContext", () => {
  it("formats standard allergens (object and array join shapes) and custom allergens", () => {
    const context = buildUserAllergyProfileContext({
      tracePreference: "avoid",
      userAllergens: [
        {
          custom_name: null,
          severity: "strict",
          avoid_traces: true,
          allergens: { name: "Peanuts", slug: "peanuts" },
        },
        {
          custom_name: null,
          severity: "moderate",
          avoid_traces: false,
          allergens: [{ name: "Milk / Dairy", slug: "milk-dairy" }],
        },
        {
          custom_name: "Kiwi",
          severity: null,
          avoid_traces: null,
          allergens: null,
        },
      ],
    });

    expect(context).toContain(
      "Trace / cross-contact preference: avoid (treat facility/trace warnings as AVOID)"
    );
    expect(context).toContain(
      "  - Peanuts — severity: strict, avoid traces: yes"
    );
    expect(context).toContain(
      "  - Milk / Dairy — severity: moderate, avoid traces: no"
    );
    expect(context).toContain(
      "  - Kiwi (custom) — severity: strict, avoid traces: yes"
    );
  });

  it("explains when the allergy profile has no tracked allergens", () => {
    const context = buildUserAllergyProfileContext({
      tracePreference: "caution",
      userAllergens: [],
    });

    expect(context).toContain(
      "Trace / cross-contact preference: caution (treat facility/trace warnings as CAUTION)"
    );
    expect(context).toContain("Tracked allergens: None configured yet.");
    expect(context).toContain("Allergy Profile page");
  });

  it("skips malformed rows with neither custom_name nor allergens", () => {
    const context = buildUserAllergyProfileContext({
      tracePreference: "caution",
      userAllergens: [
        {
          custom_name: "   ",
          severity: "strict",
          avoid_traces: true,
          allergens: null,
        },
        {
          custom_name: null,
          severity: "mild",
          avoid_traces: false,
          allergens: [],
        },
        {
          custom_name: null,
          severity: "strict",
          avoid_traces: true,
          allergens: { name: "Soy", slug: "soy" },
        },
      ],
    });

    expect(context).toContain("Tracked allergens:");
    expect(context).toContain(
      "  - Soy — severity: strict, avoid traces: yes"
    );
    expect(context).not.toContain("(custom)");
    expect(context).not.toContain("None configured yet");
  });
});
