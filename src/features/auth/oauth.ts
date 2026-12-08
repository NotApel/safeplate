export function sanitizeRedirectPath(
  next: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.startsWith("/\\") ||
    /[\r\n]/.test(next)
  ) {
    return fallback;
  }

  return next;
}

export function getAuthCallbackErrorMessage(
  errorCode: string | null | undefined
): string | null {
  if (!errorCode) {
    return null;
  }

  if (errorCode === "oauth_cancelled") {
    return "Google sign-in was cancelled. You can try again or use your email and password.";
  }

  if (errorCode === "auth_callback_failed") {
    return "We couldn't complete Google sign-in. Please try again.";
  }

  return "We couldn't sign you in. Please try again.";
}
