"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface AuthFormState {
  error: string | null;
  notice: string | null;
}

export const emptyAuthFormState: AuthFormState = { error: null, notice: null };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  redirect("/");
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
    redirect("/");
  }

  return {
    error: null,
    notice:
      "Account created! Check your inbox for the confirmation link, then sign in.",
  };
}
