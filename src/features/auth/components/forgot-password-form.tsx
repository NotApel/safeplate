"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordResetAction } from "../actions";
import { emptyAuthFormState } from "../state";
import { AuthFeedback } from "./auth-feedback";

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    requestPasswordResetAction,
    emptyAuthFormState
  );

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <AuthFeedback state={state} />

      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email address</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          spellCheck={false}
          autoCapitalize="none"
          required
          aria-invalid={state.error ? true : undefined}
        />
      </div>

      <Button type="submit" size="lg" disabled={isPending} className="w-full">
        {isPending ? (
          <>
            <Loader2 className="animate-spin" aria-hidden />
            Sending reset link…
          </>
        ) : (
          "Send reset link"
        )}
      </Button>

      {state.notice && (
        <Link
          href="/reset-password"
          className="text-center text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Already have a reset link? Set a new password
        </Link>
      )}

      <p className="text-center text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link
          href="/login"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
