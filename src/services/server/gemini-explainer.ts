import { GoogleGenAI } from "@google/genai";
import type { AnalysisResult } from "@/core/allergen-engine/types";

interface ExplainScanInput {
  productName: string;
  ingredientsText: string;
  analysis: AnalysisResult;
}

export async function generateScanExplanation(
  input: ExplainScanInput
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return buildFallbackExplanation(input.analysis);
  }

  const ai = new GoogleGenAI({ apiKey });

  const matchedList =
    input.analysis.matches.length > 0
      ? input.analysis.matches
          .map((m) => `- "${m.matchedTerm}" (${m.matchType} match for ${m.allergenName}, severity: ${m.severity})`)
          .join("\n")
      : "None";

  const prompt = [
    `Product: ${input.productName || "Unnamed food label"}`,
    `Locked Deterministic Verdict: ${input.analysis.verdict}`,
    `Deterministic Summary: ${input.analysis.summary}`,
    `Matched Allergens:\n${matchedList}`,
    `Ingredients Text:\n${input.ingredientsText}`,
  ].join("\n\n");

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        systemInstruction: [
          "You are SafePlate's ingredient explainer.",
          "The deterministic allergen verdict is FINAL and MUST NEVER be downgraded, contradicted, or softened.",
          "If the verdict is AVOID, clearly explain why the flagged ingredients are a risk.",
          "If the verdict is CAUTION, explain the trace/cross-contact warning.",
          "If the verdict is UNABLE_TO_VERIFY, explain that the text was incomplete or unreadable and advise retaking the photo.",
          "If the verdict is SAFE, note that no listed allergens from the user's profile were found, while reminding them to always double-check the physical package.",
          "Briefly explain any technical or unfamiliar food additive/ingredient names in plain, beginner-friendly language in 2-4 short sentences.",
        ].join(" "),
        temperature: 0.2,
        maxOutputTokens: 300,
      },
    });

    return response.text?.trim() || buildFallbackExplanation(input.analysis);
  } catch {
    return buildFallbackExplanation(input.analysis);
  }
}

function buildFallbackExplanation(analysis: AnalysisResult): string {
  switch (analysis.verdict) {
    case "AVOID":
      return "Our deterministic check found ingredients matching your allergy profile. Please avoid this product and verify the physical label.";
    case "CAUTION":
      return "A trace or cross-contact warning was detected on this label. Review the highlighted text carefully before consuming.";
    case "UNABLE_TO_VERIFY":
      return "The label text could not be verified reliably. Please retake a clearer photo or review your allergy profile.";
    case "SAFE":
      return "No allergens from your profile were detected in the scanned text. Always double-check the physical package before eating.";
  }
}