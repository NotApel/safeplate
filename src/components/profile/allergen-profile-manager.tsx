"use client";

import { useState } from "react";
import { Check, Plus, ShieldAlert, AlertTriangle, X } from "lucide-react";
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

export interface AllergenOption {
  id: string;
  name: string;
  slug: string;
  category: string;
}

export interface UserAllergenEntry {
  id: string;
  allergen_id: string | null;
  custom_name: string | null;
  severity: string;
  avoid_traces: boolean;
}

interface AllergenProfileManagerProps {
  initialTracePreference: "caution" | "avoid";
  allergens: AllergenOption[];
  initialUserAllergens: UserAllergenEntry[];
}

export function AllergenProfileManager({
  initialTracePreference,
  allergens,
  initialUserAllergens,
}: AllergenProfileManagerProps) {
  const [tracePreference, setTracePreference] = useState<"caution" | "avoid">(
    initialTracePreference
  );
  const [userAllergens, setUserAllergens] = useState<UserAllergenEntry[]>(
    initialUserAllergens
  );
  const [customInput, setCustomInput] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const activeAllergenIds = new Set(
    userAllergens.map((ua) => ua.allergen_id).filter(Boolean)
  );
  const customAllergens = userAllergens.filter(
    (ua) => ua.custom_name !== null
  );

  async function handleToggleAllergen(allergen: AllergenOption) {
    const currentlyEnabled = activeAllergenIds.has(allergen.id);
    setBusyId(allergen.id);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/profile/allergens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          allergenId: allergen.id,
          enabled: !currentlyEnabled,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Could not update allergen");
      }

      if (!currentlyEnabled && data.userAllergen) {
        setUserAllergens((prev) => [...prev, data.userAllergen]);
        setStatusMessage({
          type: "success",
          text: `${allergen.name} added to your profile.`,
        });
      } else {
        setUserAllergens((prev) =>
          prev.filter((ua) => ua.allergen_id !== allergen.id)
        );
        setStatusMessage({
          type: "success",
          text: `${allergen.name} removed from your profile.`,
        });
      }
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to update allergen",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddCustom(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = customInput.trim();
    if (trimmed.length < 2) return;

    setBusyId("custom-add");
    setStatusMessage(null);

    try {
      const res = await fetch("/api/profile/allergens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customName: trimmed }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Could not add custom allergen");
      }

      setUserAllergens((prev) => [...prev, data.userAllergen]);
      setCustomInput("");
      setStatusMessage({
        type: "success",
        text: `Added "${trimmed}" to your profile.`,
      });
    } catch (err) {
      setStatusMessage({
        type: "error",
        text:
          err instanceof Error ? err.message : "Failed to add custom allergen",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemoveCustom(entry: UserAllergenEntry) {
    setBusyId(entry.id);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/profile/allergens", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: entry.id }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Could not remove allergen");
      }

      setUserAllergens((prev) => prev.filter((ua) => ua.id !== entry.id));
      setStatusMessage({
        type: "success",
        text: `Removed "${entry.custom_name}" from your profile.`,
      });
    } catch (err) {
      setStatusMessage({
        type: "error",
        text:
          err instanceof Error ? err.message : "Failed to remove allergen",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleTraceChange(nextValue: "caution" | "avoid") {
    if (nextValue === tracePreference) return;
    setBusyId("trace");
    setStatusMessage(null);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tracePreference: nextValue }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Could not update trace preference");
      }

      setTracePreference(nextValue);
      setStatusMessage({
        type: "success",
        text: `Cross-contact warnings will now show as ${nextValue.toUpperCase()}.`,
      });
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to update preference",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {statusMessage && (
        <div
          role={statusMessage.type === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            statusMessage.type === "error"
              ? "border-status-avoid/30 bg-status-avoid-bg text-status-avoid"
              : "border-status-safe/30 bg-status-safe-bg text-status-safe"
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Common Allergens */}
      <Card>
        <CardHeader>
          <CardTitle>Common Allergens</CardTitle>
          <CardDescription>
            Select all allergens you need SafePlate to flag when scanning
            ingredient labels.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {allergens.map((allergen) => {
              const isSelected = activeAllergenIds.has(allergen.id);
              const isBusy = busyId === allergen.id;
              return (
                <button
                  key={allergen.id}
                  type="button"
                  disabled={isBusy}
                  aria-pressed={isSelected}
                  onClick={() => handleToggleAllergen(allergen)}
                  className={`flex min-h-[48px] items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                    isSelected
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <span>{allergen.name}</span>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background"
                    }`}
                  >
                    {isSelected && (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Custom Allergens */}
      <Card>
        <CardHeader>
          <CardTitle>Custom Allergens &amp; Sensitivities</CardTitle>
          <CardDescription>
            Add specific ingredients not listed above (for example: Mustard,
            Sulfites, Lupin).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={handleAddCustom}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <div className="flex-1">
              <Label htmlFor="custom-allergen" className="sr-only">
                Custom allergen name
              </Label>
              <Input
                id="custom-allergen"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="e.g. Mustard, Sulfites, Chickpea"
                minLength={2}
                maxLength={60}
                className="min-h-[44px]"
              />
            </div>
            <Button
              type="submit"
              disabled={
                busyId === "custom-add" || customInput.trim().length < 2
              }
              className="min-h-[44px]"
            >
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Add Allergen
            </Button>
          </form>

          {customAllergens.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No custom allergens added yet.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {customAllergens.map((entry) => (
                <span
                  key={entry.id}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-primary/30 bg-primary/10 pl-3.5 pr-2 text-sm font-medium text-foreground"
                >
                  <span>{entry.custom_name}</span>
                  <button
                    type="button"
                    disabled={busyId === entry.id}
                    onClick={() => handleRemoveCustom(entry)}
                    aria-label={`Remove ${entry.custom_name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Trace / Cross-Contact Preference */}
      <Card>
        <CardHeader>
          <CardTitle>Cross-Contact &amp; Trace Warnings</CardTitle>
          <CardDescription>
            Choose how SafePlate should classify &ldquo;May contain&rdquo; or
            &ldquo;Processed in a facility&rdquo; warnings.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={busyId === "trace"}
            aria-pressed={tracePreference === "caution"}
            onClick={() => handleTraceChange("caution")}
            className={`flex min-h-[64px] items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
              tracePreference === "caution"
                ? "border-status-caution bg-status-caution-bg/50"
                : "border-border bg-card hover:bg-muted"
            }`}
          >
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-status-caution"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-foreground">
                Treat traces as CAUTION
              </p>
              <p className="text-xs text-muted-foreground">
                Flags trace warnings in amber so you can decide based on your
                sensitivity.
              </p>
            </div>
          </button>

          <button
            type="button"
            disabled={busyId === "trace"}
            aria-pressed={tracePreference === "avoid"}
            onClick={() => handleTraceChange("avoid")}
            className={`flex min-h-[64px] items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
              tracePreference === "avoid"
                ? "border-status-avoid bg-status-avoid-bg/50"
                : "border-border bg-card hover:bg-muted"
            }`}
          >
            <ShieldAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-status-avoid"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-foreground">
                Treat traces as AVOID
              </p>
              <p className="text-xs text-muted-foreground">
                Strictest setting—treats any trace or facility warning as
                unsafe.
              </p>
            </div>
          </button>
        </CardContent>
      </Card>
    </div>
  );
}
