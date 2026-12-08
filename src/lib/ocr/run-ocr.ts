import { createWorker, type Worker } from "tesseract.js";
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

const MAX_OCR_DIMENSION = 1600;

// Progress callbacks differ per scan, so the cached worker uses a mutable
// indirection the logger can read on each recognize() call.
let activeProgressCallback: ((percent: number) => void) | undefined;

let cachedWorker: Worker | null = null;
let workerPromise: Promise<Worker> | null = null;

async function getWorker(): Promise<Worker> {
  if (cachedWorker) return cachedWorker;
  if (workerPromise) return workerPromise;

  workerPromise = createWorker("eng", 1, {
    logger: (message) => {
      if (
        message.status === "recognizing text" &&
        typeof message.progress === "number" &&
        activeProgressCallback
      ) {
        activeProgressCallback(Math.round(message.progress * 100));
      }
    },
  });

  cachedWorker = await workerPromise;
  return cachedWorker;
}

/** Call on page unload to release the WASM worker and language data. */
export async function disposeOcrWorker(): Promise<void> {
  const worker = cachedWorker;
  cachedWorker = null;
  workerPromise = null;
  activeProgressCallback = undefined;
  if (worker) {
    await worker.terminate().catch(() => {});
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    void disposeOcrWorker();
  });
}

/**
 * Downscales large photos before OCR: Tesseract is faster on images capped
 * at ~1600px on the long edge with negligible accuracy loss for label text.
 */
async function downscaleForOcr(file: Blob): Promise<Blob> {
  if (typeof window === "undefined") return file;

  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;

  const longestEdge = Math.max(bitmap.width, bitmap.height);
  if (longestEdge <= MAX_OCR_DIMENSION) {
    bitmap.close();
    return file;
  }

  const scale = MAX_OCR_DIMENSION / longestEdge;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }

  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const resized = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.92)
  );

  return resized ?? file;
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
  const ocrInput = await downscaleForOcr(imageFile);

  activeProgressCallback = onProgress;
  const worker = await getWorker();

  // A failed recognize() can leave the worker in a bad state; dispose it so
  // the next scan starts fresh instead of reusing a poisoned worker.
  try {
    const { data } = await worker.recognize(ocrInput);
    const rawText = data.text?.trim() ?? "";
    const confidence =
      typeof data.confidence === "number" ? data.confidence : 0;
    const quality = evaluateOcrQuality(rawText, confidence, imageMetrics);

    return {
      rawText,
      confidence,
      quality,
    };
  } catch (err) {
    await disposeOcrWorker();
    throw err;
  } finally {
    activeProgressCallback = undefined;
  }
}
