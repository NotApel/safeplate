"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updatePasswordAction } from "../actions";
import { emptyAuthFormState } from "../state";
import { AuthFeedback } from "./auth-feedback";

export function ResetPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    updatePasswordAction,
    emptyAuthFormState
  );
  const router = useRouter();

  // Once the password is updated, send the user to sign in.
  useEffect(() => {
    if (state.notice) {
      const timer = setTimeout(() => router.push("/login"), 2500);
      return () => clearTimeout(timer);
    }
  }, [state.notice, router]);

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <AuthFeedback state={state} />

      <div className="flex flex-col gap-2">
        <Label htmlFor="password">New password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="8+ characters"
          minLength={8}
          required
          aria-invalid={state.error ? true : undefined}
          aria-describedby="password-hint"
        />
        <p id="password-hint" className="text-sm text-muted-foreground">
          At least 8 characters
        </p>
      </div>

      <Button type="submit" size="lg" disabled={isPending} className="w-full">
        {isPending ? (
          <>
            <Loader2 className="animate-spin" aria-hidden />
            Updating password…
          </>
        ) : (
          <>
            <KeyRound className="mr-2 h-4 w-4" aria-hidden />
            Update password
          </>
        )}
      </Button>

      {state.notice && (
        <Link
          href="/login"
          className="text-center text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Continue to sign in
        </Link>
      )}
    </form>
  );
}
