import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { SignInForm } from "@/components/SignInForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage() {
  return (
    <AuthShell title="Sign in" description="Use the email and password on your DineLoop account.">
      <SignInForm />
    </AuthShell>
  );
}
