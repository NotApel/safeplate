export interface OcrQualityReport {
  isReliable: boolean;
  confidence: number;
  reasons: string[];
}

export interface ImageMetrics {
  width: number;
  height: number;
  averageBrightness: number; // 0 (black) to 255 (white)
}

const MIN_CONFIDENCE = 55;
const MIN_TEXT_LENGTH = 20;
const MIN_WORD_COUNT = 3;

export function evaluateOcrQuality(
  rawText: string,
  confidence: number,
  imageMetrics?: ImageMetrics
): OcrQualityReport {
  const reasons: string[] = [];
  const trimmed = rawText.trim();

  if (imageMetrics) {
    if (imageMetrics.width < 300 || imageMetrics.height < 150) {
      reasons.push(
        "Image resolution is too low to read small ingredient text."
      );
    }
    if (imageMetrics.averageBrightness < 45) {
      reasons.push(
        "Image is too dark. Try turning on the flashlight or moving to brighter light."
      );
    } else if (imageMetrics.averageBrightness > 240) {
      reasons.push(
        "Image is overexposed/glaring. Tilt the package slightly to reduce glare."
      );
    }
  }

  if (confidence < MIN_CONFIDENCE) {
    reasons.push(
      "Text recognition confidence is too low (the photo may be blurry)."
    );
  }

  if (trimmed.length < MIN_TEXT_LENGTH) {
    reasons.push(
      "Too little text was detected. Make sure the full ingredients list is inside the frame."
    );
  } else {
    const words = trimmed
      .split(/\s+/)
      .filter((w) => /[a-zA-Z]{2,}/.test(w));

    if (words.length < MIN_WORD_COUNT) {
      reasons.push("Could not detect enough readable ingredient words.");
    }

    // Check for excessive gibberish/symbol noise from bad OCR
    const alphaChars = (trimmed.match(/[a-zA-Z]/g) ?? []).length;
    const alphaRatio = alphaChars / trimmed.length;
    if (alphaRatio < 0.45) {
      reasons.push("Extracted text contains too many unrecognized symbols.");
    }
  }

  return {
    isReliable: reasons.length === 0,
    confidence: Math.round(confidence),
    reasons,
  };
}
