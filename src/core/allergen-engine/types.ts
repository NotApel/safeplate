export type Verdict = "SAFE" | "CAUTION" | "AVOID" | "UNABLE_TO_VERIFY";

export type MatchType = "direct" | "synonym" | "trace" | "custom";

export interface UserAllergenRule {
  name: string;
  slug?: string;
  isCustom: boolean;
}

export interface AllergenMatch {
  matchedTerm: string;
  allergenName: string;
  matchType: MatchType;
  severity: "AVOID" | "CAUTION";
  startIndex: number;
  endIndex: number;
}

export interface AnalysisInput {
  ingredientsText: string;
  isOcrReliable: boolean;
  ocrFailureReasons?: string[];
  userAllergens: UserAllergenRule[];
  tracePreference: "caution" | "avoid";
}

export interface AnalysisResult {
  verdict: Verdict;
  matches: AllergenMatch[];
  summary: string;
  unverifiedReasons: string[];
  checkedAllergenCount: number;
}
