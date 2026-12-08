"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "./oauth";
import { emptyAuthFormState, type AuthFormState } from "./state";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function resolvePostAuthRedirect(formData: FormData): string {
  return sanitizeRedirectPath(
    String(formData.get("next") ?? ""),
    "/dashboard"
  );
}

export async function signInAction(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!EMAIL_PATTERN.test(email)) {
    return { ...emptyAuthFormState, error: "Enter a valid email address." };
  }
  if (!password) {
    return { ...emptyAuthFormState, error: "Enter your password." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { ...emptyAuthFormState, error: "Invalid email or password." };
  }

  revalidatePath("/", "layout");
  redirect(resolvePostAuthRedirect(formData));
}

export async function signUpAction(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (fullName.length < 2) {
    return { ...emptyAuthFormState, error: "Please enter your full name." };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { ...emptyAuthFormState, error: "Enter a valid email address." };
  }
  if (password.length < 8) {
    return {
      ...emptyAuthFormState,
      error: "Password must be at least 8 characters.",
    };
  }

  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      ...(origin ? { emailRedirectTo: `${origin}/auth/callback` } : {}),
    },
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("already registered")) {
      return {
        ...emptyAuthFormState,
        error:
          "An account with this email already exists. Try signing in instead.",
      };
    }
    if (message.includes("password")) {
      return {
        ...emptyAuthFormState,
        error: "Password must be at least 8 characters.",
      };
    }
    return {
      ...emptyAuthFormState,
      error: "Unable to create your account right now. Please try again.",
    };
  }

  // Email confirmation enabled: session is null until the user clicks the link.
  if (data.session) {
    revalidatePath("/", "layout");
    redirect(resolvePostAuthRedirect(formData));
  }

  return {
    error: null,
    notice:
      "Account created! Check your inbox for the confirmation link, then sign in.",
  };
}

export async function requestPasswordResetAction(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (!EMAIL_PATTERN.test(email)) {
    return { ...emptyAuthFormState, error: "Enter a valid email address." };
  }

  const headersList = await headers();
  const proto = headersList.get("x-forwarded-proto") ?? "http";
  const host = headersList.get("host");
  const origin = proto && host ? `${proto}://${host}` : headersList.get("origin");

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    ...(origin
      ? { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/reset-password")}` }
      : {}),
  });

  // Always show the same neutral message to avoid revealing which emails exist.
  if (error) {
    return {
      ...emptyAuthFormState,
      notice:
        "If an account exists for that email, a reset link has been sent. Please check your inbox.",
    };
  }

  return {
    error: null,
    notice:
      "If an account exists for that email, a reset link has been sent. Please check your inbox.",
  };
}

export async function updatePasswordAction(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const password = String(formData.get("password") ?? "");

  if (password.length < 8) {
    return {
      ...emptyAuthFormState,
      error: "Password must be at least 8 characters.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ...emptyAuthFormState,
      error:
        "Your reset link has expired or is invalid. Please request a new one.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { ...emptyAuthFormState, error: "Could not update your password. Please try again." };
  }

  revalidatePath("/", "layout");
  return {
    error: null,
    notice: "Password updated successfully. You can now sign in with your new password.",
  };
}
