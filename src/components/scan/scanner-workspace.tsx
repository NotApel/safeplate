"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Camera,
  FileText,
  Flashlight,
  Loader2,
  RotateCcw,
  Upload,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { runLabelOcr } from "@/lib/ocr/run-ocr";
import { useScanStore, type ScanInputMode } from "@/stores/scan-store";

interface TorchTrackCapabilities extends MediaTrackCapabilities {
  torch?: boolean;
}

export function ScannerWorkspace() {
  const {
    mode,
    productName,
    imagePreviewUrl,
    editedText,
    qualityReport,
    ocrProgress,
    isProcessingOcr,
    error,
    setMode,
    setProductName,
    setImagePreviewUrl,
    setOcrProgress,
    setProcessingOcr,
    setOcrSuccess,
    setEditedText,
    setError,
    resetScan,
  } = useScanStore();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [pendingBlob, setPendingBlob] = useState<Blob | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const router = useRouter();
  const ocrConfidence = useScanStore((s) => s.ocrConfidence);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setTorchOn(false);
      setTorchSupported(false);
    }
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    stopCamera();

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Camera access is not supported in this browser. Please upload a photo or paste ingredients."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      const [videoTrack] = stream.getVideoTracks();
      if (videoTrack && typeof videoTrack.getCapabilities === "function") {
        const caps = videoTrack.getCapabilities() as TorchTrackCapabilities;
        setTorchSupported(Boolean(caps.torch));
      }
    } catch {
      setCameraError(
        "Camera permission was denied or no camera was found. You can enable camera access in your browser settings, or upload a photo instead."
      );
    }
  }, [stopCamera]);

  useEffect(() => {
    const manageCamera = async () => {
      if (mode === "camera" && !imagePreviewUrl) {
        await startCamera();
      } else {
        await Promise.resolve().then(stopCamera);
      }
    };
    void manageCamera();

    return () => {
      void Promise.resolve().then(stopCamera);
    };
  }, [mode, imagePreviewUrl, startCamera, stopCamera]);

  async function toggleTorch() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const nextState = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: nextState } as MediaTrackConstraintSet],
      });
      setTorchOn(nextState);
    } catch {
      setTorchSupported(false);
    }
  }

  function handleCapturePhoto() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        setPendingBlob(blob);
        setImagePreviewUrl(url);
        stopCamera();
      },
      "image/jpeg",
      0.92
    );
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPendingBlob(file);
    setImagePreviewUrl(url);
    setError(null);
  }

  async function handleRunOcr() {
    if (!pendingBlob) return;
    setProcessingOcr(true);
    setOcrProgress(0);
    setError(null);

    try {
      const result = await runLabelOcr(pendingBlob, (percent) => {
        setOcrProgress(percent);
      });
      setOcrSuccess({
        rawText: result.rawText,
        confidence: result.confidence,
        quality: result.quality,
      });
    } catch {
      setError(
        "Could not process this image. Please try another photo or paste the ingredients manually."
      );
    }
  }

  function handleRetake() {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setPendingBlob(null);
    resetScan();
  }

  function switchMode(nextMode: ScanInputMode) {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setPendingBlob(null);
    resetScan();
    setMode(nextMode);
  }

  async function handleCheckAllergens() {
    if (editedText.trim().length < 3) return;
    setIsAnalyzing(true);
    setError(null);

    try {
      const res = await fetch("/api/scans/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: productName.trim(),
          ingredientsText: editedText.trim(),
          isOcrReliable: qualityReport?.isReliable ?? mode === "manual",
          ocrFailureReasons: qualityReport?.reasons ?? [],
          ocrConfidence,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Could not analyze this label.");
      }

      resetScan();
      router.push(`/scan/${data.scanId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not analyze this label."
      );
      setIsAnalyzing(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label="Ingredient input method"
        className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-card p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "camera"}
          onClick={() => switchMode("camera")}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors ${
            mode === "camera"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <Camera className="h-4 w-4" aria-hidden="true" />
          <span>Camera</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === "upload"}
          onClick={() => switchMode("upload")}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors ${
            mode === "upload"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>Upload</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === "manual"}
          onClick={() => switchMode("manual")}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors ${
            mode === "manual"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>Paste Text</span>
        </button>
      </div>

      {/* Camera Viewfinder */}
      {mode === "camera" && !imagePreviewUrl && (
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            {cameraError ? (
              <div className="space-y-4 p-6 text-center">
                <AlertTriangle
                  className="mx-auto h-10 w-10 text-status-caution"
                  aria-hidden="true"
                />
                <p className="text-sm text-foreground">{cameraError}</p>
                <div className="flex flex-wrap justify-center gap-3">
                  <Button
                    variant="outline"
                    onClick={() => switchMode("upload")}
                    className="min-h-[44px]"
                  >
                    Upload Photo Instead
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => switchMode("manual")}
                    className="min-h-[44px]"
                  >
                    Paste Ingredients
                  </Button>
                </div>
              </div>
            ) : (
              <div className="relative aspect-[3/4] max-h-[65dvh] w-full bg-slate-950 sm:aspect-video">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />

                {/* Framing Guide Overlay */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6">
                  <div className="h-44 w-full max-w-md rounded-xl border-2 border-dashed border-white/80 bg-black/10 shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]" />
                  <p className="mt-4 rounded-full bg-black/70 px-3 py-1 text-xs font-medium text-white">
                    Align the ingredients list inside the box
                  </p>
                </div>

                {/* Camera Controls */}
                <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-4 px-4">
                  {torchSupported && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={toggleTorch}
                      aria-label={
                        torchOn ? "Turn off flashlight" : "Turn on flashlight"
                      }
                      className="min-h-[44px] min-w-[44px] rounded-full"
                    >
                      <Flashlight
                        className={`h-5 w-5 ${torchOn ? "text-amber-500" : ""}`}
                      />
                    </Button>
                  )}

                  <Button
                    type="button"
                    onClick={handleCapturePhoto}
                    className="min-h-[52px] rounded-full px-8 text-base font-semibold shadow-lg"
                  >
                    <Camera className="mr-2 h-5 w-5" aria-hidden="true" />
                    Capture Label
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Upload Mode */}
      {mode === "upload" && !imagePreviewUrl && (
        <Card>
          <CardHeader>
            <CardTitle>Upload Ingredient Label Photo</CardTitle>
            <CardDescription>
              Choose a clear, well-lit photo of the ingredient list from your
              device.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
              id="label-file-upload"
            />
            <label
              htmlFor="label-file-upload"
              className="flex min-h-[180px] cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border bg-muted/40 p-6 text-center transition-colors hover:border-primary hover:bg-muted"
            >
              <Upload className="h-8 w-8 text-primary" aria-hidden="true" />
              <div>
                <p className="font-medium text-foreground">
                  Tap to choose an image
                </p>
                <p className="text-xs text-muted-foreground">
                  JPG, PNG, or WEBP
                </p>
              </div>
            </label>
          </CardContent>
        </Card>
      )}

      {/* Image Preview & OCR Trigger */}
      {imagePreviewUrl && (
        <Card>
          <CardHeader>
            <CardTitle>Captured Label</CardTitle>
            <CardDescription>
              Check that the text looks sharp and readable before scanning.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-border bg-slate-950">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagePreviewUrl}
                alt="Captured food ingredient label preview"
                className="mx-auto max-h-72 w-auto object-contain"
              />
            </div>

            {isProcessingOcr && (
              <div role="status" aria-live="polite" className="space-y-2">
                <div className="flex justify-between text-sm font-medium">
                  <span>Reading label text...</span>
                  <span>{ocrProgress}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-primary transition-all duration-200"
                    style={{ width: `${ocrProgress}%` }}
                  />
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-status-avoid/30 bg-status-avoid-bg px-4 py-3 text-sm text-status-avoid"
              >
                {error}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleRetake}
                disabled={isProcessingOcr}
                className="min-h-[44px]"
              >
                <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
                Retake / Choose Another
              </Button>

              {!qualityReport && (
                <Button
                  type="button"
                  onClick={handleRunOcr}
                  disabled={isProcessingOcr}
                  className="min-h-[44px]"
                >
                  {isProcessingOcr ? "Reading Text..." : "Read Ingredients"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* OCR Quality Report + Ingredient Text Review (also shown in Manual mode) */}
      {(qualityReport || mode === "manual") && (
        <Card>
          <CardHeader>
            <CardTitle>
              {mode === "manual"
                ? "Paste or Type Ingredients"
                : "Review Extracted Ingredients"}
            </CardTitle>
            <CardDescription>
              You can fix any misread words below before running the allergen
              check.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {qualityReport && !qualityReport.isReliable && (
              <div
                role="alert"
                className="space-y-2 rounded-xl border border-status-caution/40 bg-status-caution-bg p-4 text-sm text-status-caution"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    OCR Quality Warning (Confidence:{" "}
                    {qualityReport.confidence}%)
                  </span>
                </div>
                <ul className="list-disc space-y-1 pl-5">
                  {qualityReport.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
                <p className="font-medium">
                  Unless you correct the text below, SafePlate will mark this
                  scan as UNABLE TO VERIFY.
                </p>
              </div>
            )}

            {qualityReport && qualityReport.isReliable && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-xl border border-status-safe/30 bg-status-safe-bg px-4 py-3 text-sm font-medium text-status-safe"
              >
                <CheckCircle2
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Label text looks readable (Confidence:{" "}
                  {qualityReport.confidence}%).
                </span>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="product-name">Product Name (optional)</Label>
              <Input
                id="product-name"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g. Honey Oat Granola Bars"
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="ingredients-text">Ingredients List</Label>
              <textarea
                id="ingredients-text"
                rows={6}
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                placeholder="Ingredients: Whole grain oats, sugar, whey powder (milk)..."
                className="w-full rounded-xl border border-input bg-background px-3 py-2.5 font-mono text-sm leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
            </div>

            <Button
              type="button"
              onClick={handleCheckAllergens}
              disabled={
                isAnalyzing ||
                isProcessingOcr ||
                editedText.trim().length < 3
              }
              className="min-h-[44px] w-full sm:w-auto"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  Checking allergens…
                </>
              ) : (
                "Check Allergens"
              )}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
