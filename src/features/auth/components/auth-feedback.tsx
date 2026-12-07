"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "cn";
import type { AuthFormState } from "../actions";

export function AuthFeedback({ state }: { state: AuthFormState }) {
  if (!state.error && !state.notice) return null;

  const isError = Boolean(state.error);
  const message = state.error ?? state.notice;

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live="polite"
      className={cn(
        "flex items-start gap-2 rounded-md border px-3 py-2.5 text-sm",
        isError
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "border-primary/30 bg-primary/5 text-primary"
      )}
    >
      {isError ? (
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      ) : (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
      )}
      <span>{message}</span>
    </div>
  );
}
