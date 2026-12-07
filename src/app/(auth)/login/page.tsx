import type { Metadata } from "next";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = {
  title: "Sign in – SafePlate",
  description: "Sign in to your SafePlate account.",
};

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to SafePlate to access your allergy profile and scan history."
    >
      <LoginForm />
    </AuthShell>
  );
}
