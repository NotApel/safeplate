import type { Metadata } from "next";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { SignupForm } from "@/features/auth/components/signup-form";

export const metadata: Metadata = {
  title: "Create your profile – SafePlate",
  description: "Create a SafePlate account to protect yourself from allergens.",
};

export default function SignupPage() {
  return (
    <AuthShell
      title="Food confidence starts here."
      subtitle="Create your private profile to start scanning labels against your allergies."
    >
      <SignupForm />
    </AuthShell>
  );
}
