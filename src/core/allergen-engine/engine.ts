import { ALLERGEN_SYNONYMS, TRACE_WARNING_PATTERNS } from "./dictionary";
import type {
  AllergenMatch,
  AnalysisInput,
  AnalysisResult,
  Verdict,
} from "./types";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

interface TextRange {
  start: number;
  end: number;
}

function findTraceRanges(text: string): TextRange[] {
  const ranges: TextRange[] = [];

  for (const pattern of TRACE_WARNING_PATTERNS) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      ranges.push({
        start: match.index,
        end: match.index + match[0].length,
      });
    }
  }

  return ranges;
}

function isInsideTraceRange(index: number, ranges: TextRange[]): boolean {
  return ranges.some((r) => index >= r.start && index < r.end);
}

export function analyzeIngredients(input: AnalysisInput): AnalysisResult {
  const text = input.ingredientsText;
  const trimmed = text.trim();
  const unverifiedReasons: string[] = [];

  if (!input.isOcrReliable) {
    unverifiedReasons.push(
      ...(input.ocrFailureReasons?.length
        ? input.ocrFailureReasons
        : ["Label text could not be read reliably."])
    );
  }

  if (trimmed.length < 10) {
    unverifiedReasons.push(
      "Ingredient list is too short or incomplete to verify."
    );
  }

  if (input.userAllergens.length === 0) {
    unverifiedReasons.push(
      "No allergens are selected in your Allergy Profile."
    );
  }

  const traceRanges = findTraceRanges(text);
  const rawMatches: AllergenMatch[] = [];

  for (const rule of input.userAllergens) {
    const terms = new Set<string>();
    terms.add(rule.name.toLowerCase());

    if (!rule.isCustom && rule.slug && ALLERGEN_SYNONYMS[rule.slug]) {
      for (const synonym of ALLERGEN_SYNONYMS[rule.slug]) {
        terms.add(synonym.toLowerCase());
      }
    }

    // Sort longest-first so "peanut butter" matches before "peanut"
    const sortedTerms = Array.from(terms).sort((a, b) => b.length - a.length);

    for (const term of sortedTerms) {
      const regex = new RegExp(`\\b${escapeRegex(term)}\\b`, "gi");
      let found: RegExpExecArray | null;

      while ((found = regex.exec(text)) !== null) {
        const startIndex = found.index;
        const endIndex = startIndex + found[0].length;
        const isTrace = isInsideTraceRange(startIndex, traceRanges);

        const matchType = isTrace
          ? "trace"
          : rule.isCustom
            ? "custom"
            : term === rule.name.toLowerCase()
              ? "direct"
              : "synonym";

        const severity = isTrace
          ? input.tracePreference === "avoid"
            ? "AVOID"
            : "CAUTION"
          : "AVOID";

        rawMatches.push({
          matchedTerm: found[0],
          allergenName: rule.name,
          matchType,
          severity,
          startIndex,
          endIndex,
        });
      }
    }
  }

  // Deduplicate overlapping matches (keep longest span)
  const sortedMatches = rawMatches.sort(
    (a, b) => a.startIndex - b.startIndex || b.endIndex - a.endIndex
  );
  const matches: AllergenMatch[] = [];
  for (const candidate of sortedMatches) {
    const overlaps = matches.some(
      (existing) =>
        candidate.startIndex < existing.endIndex &&
        candidate.endIndex > existing.startIndex
    );
    if (!overlaps) {
      matches.push(candidate);
    }
  }

  // Safety-first verdict precedence
  const hasAvoid = matches.some((m) => m.severity === "AVOID");
  const hasCaution = matches.some((m) => m.severity === "CAUTION");

  let verdict: Verdict;
  let summary: string;

  if (hasAvoid) {
    verdict = "AVOID";
    summary = "One or more of your allergens were detected in this product.";
  } else if (unverifiedReasons.length > 0) {
    verdict = "UNABLE_TO_VERIFY";
    summary =
      "We could not safely verify this label. Please retake the photo or check your profile.";
  } else if (hasCaution) {
    verdict = "CAUTION";
    summary = "Possible cross-contact or trace warning detected.";
  } else {
    verdict = "SAFE";
    summary = "No listed allergens from your profile were detected.";
  }

  return {
    verdict,
    matches,
    summary,
    unverifiedReasons,
    checkedAllergenCount: input.userAllergens.length,
  };
}
