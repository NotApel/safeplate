import { describe, expect, it } from "vitest";
import { analyzeIngredients } from "../engine";
import type { UserAllergenRule } from "../types";

const peanutUser: UserAllergenRule[] = [
  { name: "Peanuts", slug: "peanuts", isCustom: false },
];

const dairyUser: UserAllergenRule[] = [
  { name: "Milk / Dairy", slug: "milk-dairy", isCustom: false },
];

describe("analyzeIngredients", () => {
  it("returns AVOID when a direct allergen match is found", () => {
    const result = analyzeIngredients({
      ingredientsText:
        "INGREDIENTS: enriched wheat flour, roasted peanuts, sugar, palm oil.",
      isOcrReliable: true,
      userAllergens: peanutUser,
      tracePreference: "caution",
    });

    expect(result.verdict).toBe("AVOID");
    expect(result.matches.length).toBeGreaterThan(0);
    expect(result.matches[0].matchedTerm.toLowerCase()).toContain("peanut");
    expect(result.matches[0].matchType).toBe("direct");
    expect(result.matches[0].severity).toBe("AVOID");
  });

  it("returns AVOID for hidden derivative synonyms like sodium caseinate", () => {
    const result = analyzeIngredients({
      ingredientsText:
        "Ingredients: water, sodium caseinate, vegetable oil, corn syrup.",
      isOcrReliable: true,
      userAllergens: dairyUser,
      tracePreference: "caution",
    });

    expect(result.verdict).toBe("AVOID");
    expect(
      result.matches.some((m) => m.matchedTerm === "sodium caseinate")
    ).toBe(true);
    expect(
      result.matches.some((m) => m.matchType === "synonym")
    ).toBe(true);
  });

  it("returns AVOID even when OCR is unreliable but an allergen is detected", () => {
    const result = analyzeIngredients({
      ingredientsText: "Ingredients: flour, peanuts, sugar, salt, oil.",
      isOcrReliable: false,
      ocrFailureReasons: [
        "Text recognition confidence is too low (the photo may be blurry).",
      ],
      userAllergens: peanutUser,
      tracePreference: "caution",
    });

    // Safety-first: a detected allergen outranks OCR unreliability
    expect(result.verdict).toBe("AVOID");
  });

  it("returns UNABLE_TO_VERIFY when OCR is unreliable and no allergens match", () => {
    const result = analyzeIngredients({
      ingredientsText: "Ingredients: oats, sugar, salt, palm oil.",
      isOcrReliable: false,
      ocrFailureReasons: ["Too little text was detected."],
      userAllergens: peanutUser,
      tracePreference: "caution",
    });

    expect(result.verdict).toBe("UNABLE_TO_VERIFY");
    expect(result.unverifiedReasons.length).toBeGreaterThan(0);
  });

  it("classifies trace warnings as CAUTION when tracePreference is caution", () => {
    const result = analyzeIngredients({
      ingredientsText:
        "Ingredients: roasted almonds, cane sugar, sea salt. Manufactured in a facility that also processes peanuts.",
      isOcrReliable: true,
      userAllergens: peanutUser,
      tracePreference: "caution",
    });

    expect(result.verdict).toBe("CAUTION");
    expect(result.matches.some((m) => m.matchType === "trace")).toBe(true);
    expect(result.matches.every((m) => m.severity === "CAUTION")).toBe(true);
  });

  it("escalates trace warnings to AVOID when tracePreference is avoid", () => {
    const result = analyzeIngredients({
      ingredientsText:
        "Ingredients: roasted almonds, cane sugar, sea salt. Manufactured in a facility that also processes peanuts.",
      isOcrReliable: true,
      userAllergens: peanutUser,
      tracePreference: "avoid",
    });

    expect(result.verdict).toBe("AVOID");
    expect(result.matches.some((m) => m.severity === "AVOID")).toBe(true);
  });

  it("returns SAFE only when OCR is reliable, allergens are configured, and nothing matches", () => {
    const result = analyzeIngredients({
      ingredientsText:
        "Ingredients: organic dried apples, cinnamon, lemon juice concentrate.",
      isOcrReliable: true,
      userAllergens: peanutUser,
      tracePreference: "caution",
    });

    expect(result.verdict).toBe("SAFE");
    expect(result.matches).toHaveLength(0);
    expect(result.unverifiedReasons).toHaveLength(0);
    expect(result.checkedAllergenCount).toBe(1);
  });

  it("returns UNABLE_TO_VERIFY when no allergens are configured in the profile", () => {
    const result = analyzeIngredients({
      ingredientsText: "Ingredients: organic dried apples, cinnamon, salt.",
      isOcrReliable: true,
      userAllergens: [],
      tracePreference: "caution",
    });

    expect(result.verdict).toBe("UNABLE_TO_VERIFY");
    expect(
      result.unverifiedReasons.some((r) => r.includes("Allergy Profile"))
    ).toBe(true);
  });
});
