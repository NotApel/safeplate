import { create } from "zustand";
import type { OcrQualityReport } from "@/lib/ocr/quality-check";

export type ScanInputMode = "camera" | "upload" | "manual";

interface ScanState {
  mode: ScanInputMode;
  productName: string;
  imagePreviewUrl: string | null;
  rawOcrText: string;
  editedText: string;
  ocrConfidence: number | null;
  qualityReport: OcrQualityReport | null;
  ocrProgress: number;
  isProcessingOcr: boolean;
  error: string | null;

  setMode: (mode: ScanInputMode) => void;
  setProductName: (name: string) => void;
  setImagePreviewUrl: (url: string | null) => void;
  setOcrProgress: (percent: number) => void;
  setProcessingOcr: (processing: boolean) => void;
  setOcrSuccess: (payload: {
    rawText: string;
    confidence: number;
    quality: OcrQualityReport;
  }) => void;
  setEditedText: (text: string) => void;
  setError: (error: string | null) => void;
  resetScan: () => void;
}

export const useScanStore = create<ScanState>((set) => ({
  mode: "camera",
  productName: "",
  imagePreviewUrl: null,
  rawOcrText: "",
  editedText: "",
  ocrConfidence: null,
  qualityReport: null,
  ocrProgress: 0,
  isProcessingOcr: false,
  error: null,

  setMode: (mode) => set({ mode, error: null }),
  setProductName: (productName) => set({ productName }),
  setImagePreviewUrl: (imagePreviewUrl) => set({ imagePreviewUrl }),
  setOcrProgress: (ocrProgress) => set({ ocrProgress }),
  setProcessingOcr: (isProcessingOcr) => set({ isProcessingOcr }),
  setOcrSuccess: ({ rawText, confidence, quality }) =>
    set({
      rawOcrText: rawText,
      editedText: rawText,
      ocrConfidence: confidence,
      qualityReport: quality,
      isProcessingOcr: false,
      ocrProgress: 100,
      error: null,
    }),
  setEditedText: (editedText) => set({ editedText }),
  setError: (error) => set({ error, isProcessingOcr: false }),
  resetScan: () =>
    set({
      productName: "",
      imagePreviewUrl: null,
      rawOcrText: "",
      editedText: "",
      ocrConfidence: null,
      qualityReport: null,
      ocrProgress: 0,
      isProcessingOcr: false,
      error: null,
    }),
}));
