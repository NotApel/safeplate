"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  HelpCircle,
  Loader2,
  RotateCcw,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Verdict } from "@/core/allergen-engine/types";

export interface ScanFlag {
  matchedTerm: string;
  allergenName: string;
  matchType: "direct" | "synonym" | "trace" | "custom";
  severity: "AVOID" | "CAUTION";
}

interface ScanResultViewProps {
  scanId: string;
  verdict: Verdict;
  productName: string;
  ingredientsText: string;
  aiExplanation: string | null;
  flags: ScanFlag[];
  ocrConfidence: number | null;
  createdAt: string;
}

const VERDICT_CONFIG: Record<
  Verdict,
  { label: string; description: string; icon: typeof Ban; classes: string }
> = {
  SAFE: {
    label: "SAFE",
    description: "No listed allergens from your profile were detected.",
    icon: CheckCircle2,
    classes: "border-status-safe bg-status-safe-bg text-status-safe",
  },
  CAUTION: {
    label: "CAUTION",
    description: "Possible cross-contact or trace warning detected.",
    icon: AlertTriangle,
    classes: "border-status-caution bg-status-caution-bg text-status-caution",
  },
  AVOID: {
    label: "AVOID",
    description: "One or more of your allergens were detected in this product.",
    icon: Ban,
    classes: "border-status-avoid bg-status-avoid-bg text-status-avoid",
  },
  UNABLE_TO_VERIFY: {
    label: "UNABLE TO VERIFY",
    description:
      "We could not safely verify this label. Please retake the photo or check your profile.",
    icon: HelpCircle,
    classes: "border-status-unknown bg-status-unknown-bg text-status-unknown",
  },
};

const MATCH_TYPE_LABELS: Record<ScanFlag["matchType"], string> = {
  direct: "Direct match",
  synonym: "Hidden derivative",
  trace: "Trace / facility warning",
  custom: "Custom allergen",
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

interface Segment {
  text: string;
  isMatch: boolean;
  severity?: "AVOID" | "CAUTION";
}

function buildSegments(text: string, flags: ScanFlag[]): Segment[] {
  const terms = Array.from(
    new Set(flags.map((f) => f.matchedTerm).filter(Boolean))
  );
  if (terms.length === 0 || !text) {
    return [{ text, isMatch: false }];
  }

  // Longest-first alternation so "peanut butter" wins over "peanut"
  const sorted = [...terms].sort((a, b) => b.length - a.length);
  const regex = new RegExp(
    `\\b(${sorted.map(escapeRegex).join("|")})\\b`,
    "gi"
  );

  const segments: Segment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index), isMatch: false });
    }
    const flag = flags.find(
      (f) => f.matchedTerm.toLowerCase() === match![0].toLowerCase()
    );
    segments.push({
      text: match[0],
      isMatch: true,
      severity: flag?.severity,
    });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), isMatch: false });
  }

  return segments;
}

export function ScanResultView({
  scanId,
  verdict,
  productName,
  ingredientsText,
  aiExplanation,
  flags,
  ocrConfidence,
  createdAt,
}: ScanResultViewProps) {
  const config = VERDICT_CONFIG[verdict];
  const VerdictIcon = config.icon;
  const segments = buildSegments(ingredientsText, flags);
  const formattedDate = new Date(createdAt).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // The analyze route returns before the AI explanation is ready; fetch it
  // here (served instantly if the background task already stored it).
  const [explanation, setExplanation] = useState<string | null>(aiExplanation);
  const [explanationError, setExplanationError] = useState(false);

  useEffect(() => {
    if (aiExplanation) return;
    let cancelled = false;

    async function loadExplanation() {
      try {
        const res = await fetch(`/api/scans/${scanId}/explanation`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "unavailable");
        if (!cancelled) setExplanation(data.explanation);
      } catch {
        if (!cancelled) setExplanationError(true);
      }
    }

    void loadExplanation();
    return () => {
      cancelled = true;
    };
  }, [aiExplanation, scanId]);

  return (
    <div className="space-y-6">
      {/* Verdict Banner */}
      <div
        role="status"
        aria-live="polite"
        className={`flex items-start gap-4 rounded-2xl border p-5 sm:p-6 ${config.classes}`}
      >
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-card/60">
          <VerdictIcon className="h-7 w-7" aria-hidden="true" />
        </div>
        <div>
          <p className="text-xl font-bold tracking-tight sm:text-2xl">
            {config.label}
          </p>
          <p className="mt-1 text-sm font-medium opacity-90">
            {config.description}
          </p>
          <p className="mt-2 text-xs opacity-75">
            {productName ? `${productName} · ` : ""}Scanned {formattedDate}
            {ocrConfidence !== null
              ? ` · OCR confidence ${ocrConfidence}%`
              : ""}
          </p>
        </div>
      </div>

      {/* Deterministic Findings */}
      {verdict === "UNABLE_TO_VERIFY" ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-status-unknown" aria-hidden="true" />
              Why we could not verify
            </CardTitle>
            <CardDescription>
              SafePlate refuses to guess when safety cannot be guaranteed.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              The label text could not be read reliably, was too short, or your
              Allergy Profile has no allergens selected yet. This is not a
              &ldquo;safe&rdquo; result.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link
                href="/scan"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-border bg-background px-4 text-sm font-medium hover:bg-muted"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Retake / Rescan
              </Link>
              <Link
                href="/profile"
                className="inline-flex min-h-[44px] items-center justify-center rounded-md px-4 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                Update allergy profile
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : flags.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
              Deterministic Findings
            </CardTitle>
            <CardDescription>
              Detected by SafePlate&apos;s allergen engine — these results are
              final and cannot be overridden.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {flags.map((flag, index) => (
                <li
                  key={`${flag.matchedTerm}-${index}`}
                  className="flex flex-col gap-1.5 rounded-xl border border-border bg-muted/40 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-foreground">
                      <span className="font-mono">&ldquo;{flag.matchedTerm}&rdquo;</span>
                      {" "}→ {flag.allergenName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {MATCH_TYPE_LABELS[flag.matchType]}
                    </p>
                  </div>
                  <span
                    className={`inline-flex min-h-[28px] w-fit items-center rounded-full px-3 text-xs font-bold ${
                      flag.severity === "AVOID"
                        ? "bg-status-avoid-bg text-status-avoid"
                        : "bg-status-caution-bg text-status-caution"
                    }`}
                  >
                    {flag.severity}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {/* Highlighted Ingredient Text */}
      <Card>
        <CardHeader>
          <CardTitle>Ingredient Text</CardTitle>
          <CardDescription>
            Matched allergens are highlighted directly in the text.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap rounded-xl border border-input bg-background px-4 py-3 font-mono text-sm leading-relaxed">
            {segments.map((segment, index) =>
              segment.isMatch ? (
                <mark
                  key={index}
                  className={`rounded px-0.5 font-semibold ${
                    segment.severity === "AVOID"
                      ? "bg-status-avoid-bg text-status-avoid"
                      : "bg-status-caution-bg text-status-caution"
                  }`}
                >
                  {segment.text}
                </mark>
              ) : (
                <span key={index}>{segment.text}</span>
              )
            )}
          </p>
        </CardContent>
      </Card>

      {/* AI Explanation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            AI Explanation
          </CardTitle>
          <CardDescription>
            Contextual guidance generated from the verdict above — advisory
            only.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {explanation ? (
            <p className="text-sm leading-relaxed text-foreground">
              {explanation}
            </p>
          ) : explanationError ? (
            <p className="text-sm text-muted-foreground">
              No explanation is available for this scan.
            </p>
          ) : (
            <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Generating explanation…
            </p>
          )}
          <Link
            href={`/assistant?scanId=${scanId}`}
            className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3.5 py-2 text-sm font-medium text-primary hover:bg-muted"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Ask follow-up questions about this scan
          </Link>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href="/scan"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/80"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Scan another label
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-border bg-background px-4 text-sm font-medium hover:bg-muted"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
