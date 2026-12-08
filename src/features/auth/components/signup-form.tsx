"use client";

import Link from "next/link";
import { Suspense, useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signUpAction } from "../actions";
import { emptyAuthFormState, type AuthFormState } from "../state";
import { AuthDivider } from "./auth-divider";
import { AuthFeedback } from "./auth-feedback";
import { GoogleAuthButton } from "./google-auth-button";

function NextPathField() {
  const searchParams = useSearchParams();
  return <input type="hidden" name="next" value={searchParams.get("next") ?? ""} />;
}

function GoogleButtonWithNext({
  isPending,
  setOauthError,
}: {
  isPending: boolean;
  setOauthError: (v: string | null) => void;
}) {
  const searchParams = useSearchParams();
  return (
    <GoogleAuthButton
      label="Continue with Google"
      disabled={isPending}
      onStart={() => setOauthError(null)}
      onError={setOauthError}
      nextPath={searchParams.get("next") ?? ""}
    />
  );
}

export function SignupForm() {
  const [state, formAction, isPending] = useActionState(
    signUpAction,
    emptyAuthFormState
  );
  const [oauthError, setOauthError] = useState<string | null>(null);

  const activeFeedback: AuthFormState = oauthError
    ? { error: oauthError, notice: null }
    : state;

  return (
    <div className="flex flex-col gap-5">
      <AuthFeedback state={activeFeedback} />

      <Suspense fallback={null}>
        <GoogleButtonWithNext isPending={isPending} setOauthError={setOauthError} />
      </Suspense>

      <AuthDivider />

      <form
        action={formAction}
        onSubmit={() => setOauthError(null)}
        className="flex flex-col gap-5"
        noValidate
      >
        <Suspense fallback={null}>
          <NextPathField />
        </Suspense>
        <div className="flex flex-col gap-2">
          <Label htmlFor="fullName">Full name</Label>
          <Input
            id="fullName"
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder="Full name"
            required
            aria-invalid={activeFeedback.error ? true : undefined}
          />
        </div>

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
            aria-invalid={activeFeedback.error ? true : undefined}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="8+ characters"
            minLength={8}
            required
            aria-invalid={activeFeedback.error ? true : undefined}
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
              Creating account…
            </>
          ) : (
            "Create account"
          )}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          Already protected?{" "}
          <Link
            href="/login"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
