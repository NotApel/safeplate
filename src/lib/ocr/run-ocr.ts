import { createWorker } from "tesseract.js";
import {
  evaluateOcrQuality,
  type ImageMetrics,
  type OcrQualityReport,
} from "./quality-check";

export interface OcrResult {
  rawText: string;
  confidence: number;
  quality: OcrQualityReport;
}

async function measureImage(file: Blob): Promise<ImageMetrics | undefined> {
  if (typeof window === "undefined") return undefined;

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const sampleWidth = Math.min(img.width, 400);
        const sampleHeight = Math.max(
          1,
          Math.round((img.height / img.width) * sampleWidth)
        );
        canvas.width = sampleWidth;
        canvas.height = sampleHeight;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({
            width: img.width,
            height: img.height,
            averageBrightness: 128,
          });
          return;
        }

        ctx.drawImage(img, 0, 0, sampleWidth, sampleHeight);
        const { data } = ctx.getImageData(0, 0, sampleWidth, sampleHeight);

        let totalBrightness = 0;
        const pixelCount = data.length / 4;
        for (let i = 0; i < data.length; i += 4) {
          // Standard luminance formula
          totalBrightness +=
            0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        }

        resolve({
          width: img.width,
          height: img.height,
          averageBrightness: totalBrightness / Math.max(1, pixelCount),
        });
      } finally {
        URL.revokeObjectURL(url);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(undefined);
    };

    img.src = url;
  });
}

export async function runLabelOcr(
  imageFile: Blob,
  onProgress?: (percent: number) => void
): Promise<OcrResult> {
  const imageMetrics = await measureImage(imageFile);

  const worker = await createWorker("eng", 1, {
    logger: (message) => {
      if (
        message.status === "recognizing text" &&
        typeof message.progress === "number"
      ) {
        onProgress?.(Math.round(message.progress * 100));
      }
    },
  });

  try {
    const { data } = await worker.recognize(imageFile);
    const rawText = data.text?.trim() ?? "";
    const confidence =
      typeof data.confidence === "number" ? data.confidence : 0;
    const quality = evaluateOcrQuality(rawText, confidence, imageMetrics);

    return {
      rawText,
      confidence,
      quality,
    };
  } finally {
    await worker.terminate();
  }
}
