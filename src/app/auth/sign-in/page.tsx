import type { Metadata } from "next";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { AuthShell } from "@/components/AuthShell";
import { SignInForm } from "@/components/SignInForm";
import { safeNext } from "@/lib/next-path";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function SignInPage({ searchParams }: PageProps<"/auth/sign-in">) {
  const next = safeNext((await searchParams).next);
  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to your restaurant. Your whole team uses this page, each with their own account."
      footer={
        <Text color="secondary">
          Only looking? <Link href="/login">Open the demo restaurant</Link>
        </Text>
      }
    >
      <SignInForm next={next} />
    </AuthShell>
  );
}
