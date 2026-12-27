import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { SignUpForm } from "@/components/SignUpForm";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

export default function SignUpPage() {
  return (
    <AuthShell title="Create an account" description="Email and password for DineLoop. Staff screens still use the demo phone sign-in.">
      <SignUpForm />
    </AuthShell>
  );
}
