"use client";

import Link from "next/link";
import { Suspense, useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signInAction } from "../actions";
import { getAuthCallbackErrorMessage } from "../oauth";
import { emptyAuthFormState, type AuthFormState } from "../state";
import { AuthDivider } from "./auth-divider";
import { AuthFeedback } from "./auth-feedback";
import { GoogleAuthButton } from "./google-auth-button";

const initialState: AuthFormState = emptyAuthFormState;

function OAuthCallbackError() {
  const searchParams = useSearchParams();
  const message = getAuthCallbackErrorMessage(searchParams.get("error"));

  if (!message) {
    return null;
  }

  return <AuthFeedback state={{ error: message, notice: null }} />;
}

/**
 * useSearchParams() cannot be evaluated during static prerender, so reads of
 * ?next= must live inside a component wrapped in <Suspense>.
 */
function NextPathField() {
  const searchParams = useSearchParams();
  return <input type="hidden" name="next" value={searchParams.get("next") ?? ""} />;
}

function GoogleButtonWithNext({
  isPending,
  setHasInteracted,
  setOauthError,
}: {
  isPending: boolean;
  setHasInteracted: (v: boolean) => void;
  setOauthError: (v: string | null) => void;
}) {
  const searchParams = useSearchParams();
  return (
    <GoogleAuthButton
      disabled={isPending}
      onStart={() => {
        setHasInteracted(true);
        setOauthError(null);
      }}
      onError={setOauthError}
      nextPath={searchParams.get("next") ?? ""}
    />
  );
}

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(signInAction, initialState);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);

  const activeFeedback: AuthFormState = oauthError
    ? { error: oauthError, notice: null }
    : state;
  const hasActiveFeedback = Boolean(
    activeFeedback.error || activeFeedback.notice
  );

  return (
    <div className="flex flex-col gap-5">
      {hasActiveFeedback ? (
        <AuthFeedback state={activeFeedback} />
      ) : !hasInteracted ? (
        <Suspense fallback={null}>
          <OAuthCallbackError />
        </Suspense>
      ) : null}

      <Suspense fallback={null}>
        <GoogleButtonWithNext
          isPending={isPending}
          setHasInteracted={setHasInteracted}
          setOauthError={setOauthError}
        />
      </Suspense>

      <AuthDivider />

      <form
        action={formAction}
        onSubmit={() => {
          setHasInteracted(true);
          setOauthError(null);
        }}
        className="flex flex-col gap-5"
        noValidate
      >
        <Suspense fallback={null}>
          <NextPathField />
        </Suspense>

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
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              href="/forgot-password"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            aria-invalid={activeFeedback.error ? true : undefined}
          />
        </div>

        <Button type="submit" size="lg" disabled={isPending} className="w-full">
          {isPending ? (
            <>
              <Loader2 className="animate-spin" aria-hidden />
              Signing in…
            </>
          ) : (
            "Sign in"
          )}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          New to SafePlate?{" "}
          <Link
            href="/signup"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </form>
    </div>
  );
}
