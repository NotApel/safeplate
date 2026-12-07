"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  HelpCircle,
  Loader2,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface HistoryFlag {
  matched_term: string;
  allergen_name: string;
  match_type: "direct" | "synonym" | "trace" | "custom";
  severity: "AVOID" | "CAUTION";
}

export interface HistoryScan {
  id: string;
  product_name: string | null;
  verdict: string;
  ocr_confidence: number | null;
  created_at: string;
  scan_flags: HistoryFlag[] | HistoryFlag | null;
}

const FILTERS: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "AVOID", label: "Avoid" },
  { key: "CAUTION", label: "Caution" },
  { key: "SAFE", label: "Safe" },
  { key: "UNABLE_TO_VERIFY", label: "Unverified" },
];

const VERDICT_ICONS: Record<string, typeof Ban> = {
  SAFE: CheckCircle2,
  CAUTION: AlertTriangle,
  AVOID: Ban,
  UNABLE_TO_VERIFY: HelpCircle,
};

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recently";
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  if (hours < 48) return "Yesterday";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function verdictClasses(verdict: string): string {
  switch (verdict) {
    case "SAFE":
      return "bg-status-safe-bg text-status-safe";
    case "CAUTION":
      return "bg-status-caution-bg text-status-caution";
    case "AVOID":
      return "bg-status-avoid-bg text-status-avoid";
    default:
      return "bg-status-unknown-bg text-status-unknown";
  }
}

export function HistoryList({ initialScans }: { initialScans: HistoryScan[] }) {
  const [scans, setScans] = useState<HistoryScan[]>(initialScans);
  const [activeFilter, setActiveFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const counts = {
    all: scans.length,
    AVOID: scans.filter((s) => s.verdict === "AVOID").length,
    CAUTION: scans.filter((s) => s.verdict === "CAUTION").length,
    SAFE: scans.filter((s) => s.verdict === "SAFE").length,
    UNABLE_TO_VERIFY: scans.filter((s) => s.verdict === "UNABLE_TO_VERIFY")
      .length,
  };

  const normalized = scans.map((scan) => ({
    ...scan,
    flags: Array.isArray(scan.scan_flags)
      ? scan.scan_flags
      : scan.scan_flags
        ? [scan.scan_flags]
        : [],
  }));

  const query = search.trim().toLowerCase();

  const filtered = normalized.filter((scan) => {
    if (activeFilter !== "all" && scan.verdict !== activeFilter) return false;
    if (!query) return true;
    const nameMatch = (scan.product_name ?? "").toLowerCase().includes(query);
    const flagMatch = scan.flags.some(
      (f) =>
        f.matched_term.toLowerCase().includes(query) ||
        f.allergen_name.toLowerCase().includes(query)
    );
    return nameMatch || flagMatch;
  });

  async function handleDelete(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/scans/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not delete scan");
      setScans((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete scan");
    } finally {
      setBusyId(null);
    }
  }

  async function handleClearAll() {
    setBusyId("clear-all");
    setError(null);
    try {
      const res = await fetch("/api/scans", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Could not clear history");
      }
      setScans([]);
      setConfirmClear(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not clear history");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Search + Filters */}
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product or allergen…"
              aria-label="Search scan history"
              className="min-h-[44px] pl-10"
            />
          </div>

          <div
            role="tablist"
            aria-label="Filter scans by verdict"
            className="flex flex-wrap gap-2"
          >
            {FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={activeFilter === item.key}
                onClick={() => setActiveFilter(item.key)}
                className={`min-h-[36px] rounded-full px-3.5 text-sm font-medium transition-colors ${
                  activeFilter === item.key
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {item.label} (
                {counts[item.key as keyof typeof counts] ?? 0})
              </button>
            ))}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-status-avoid/30 bg-status-avoid-bg px-4 py-3 text-sm text-status-avoid"
            >
              {error}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Scan List */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <RotateCcw className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
            <div>
              <p className="font-semibold text-foreground">
                {scans.length === 0
                  ? "No scans yet"
                  : "No matching scans"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {scans.length === 0
                  ? "Scans you take with the label scanner will appear here."
                  : "Try adjusting your search or filter above."}
              </p>
            </div>
            <Link
              href="/scan"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/80"
            >
              Scan a label
            </Link>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {filtered.map((scan) => {
            const VerdictIcon =
              VERDICT_ICONS[scan.verdict] ?? HelpCircle;
            return (
              <li key={scan.id}>
                <Card>
                  <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${verdictClasses(scan.verdict)}`}
                        >
                          <VerdictIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          {scan.verdict === "UNABLE_TO_VERIFY"
                            ? "UNVERIFIED"
                            : scan.verdict}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatTimestamp(scan.created_at)}
                        </span>
                      </div>
                      <Link
                        href={`/scan/${scan.id}`}
                        className="mt-2 block truncate font-semibold text-foreground hover:text-primary"
                      >
                        {scan.product_name || "Scanned Label"}
                      </Link>
                      {scan.flags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {Array.from(
                            new Set(
                              scan.flags.map((f) => f.allergen_name)
                            )
                          )
                            .slice(0, 5)
                            .map((name) => (
                              <span
                                key={name}
                                className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
                              >
                                {name}
                              </span>
                            ))}
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(scan.id)}
                        disabled={busyId === scan.id}
                        aria-label={`Delete scan for ${scan.product_name || "scanned label"}`}
                        className="min-h-[44px] text-muted-foreground hover:text-status-avoid"
                      >
                        {busyId === scan.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {/* Clear All */}
      {scans.length > 0 && (
        <div className="flex justify-center">
          {confirmClear ? (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-status-avoid/30 bg-status-avoid-bg/50 px-4 py-3">
              <span className="text-sm font-medium text-foreground">
                Delete all {scans.length} scans?
              </span>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleClearAll}
                disabled={busyId === "clear-all"}
                className="min-h-[44px]"
              >
                {busyId === "clear-all" ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  "Yes, delete all"
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px]"
              >
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              variant="ghost"
              onClick={() => setConfirmClear(true)}
              className="min-h-[44px] text-muted-foreground hover:text-status-avoid"
            >
              <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
              Clear scan history
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
