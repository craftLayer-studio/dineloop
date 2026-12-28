import type { Metadata } from "next";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { AuthShell } from "@/components/AuthShell";
import { SignUpForm } from "@/components/SignUpForm";
import { TRIAL_DAYS } from "@/domain";
import { safeNext } from "@/lib/next-path";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

export default async function SignUpPage({ searchParams }: PageProps<"/auth/sign-up">) {
  const next = safeNext((await searchParams).next);
  const invited = next?.startsWith("/invite/");
  return (
    <AuthShell
      title={invited ? "Join your team" : "Start your restaurant"}
      description={
        invited
          ? "Use the email address your invitation was made for."
          : `Free for ${TRIAL_DAYS} days, no card needed. Guests see nothing until you publish your menu.`
      }
      footer={
        <Text color="secondary">
          By creating an account you accept the <Link href="/terms">terms</Link> and the <Link href="/privacy">privacy notice</Link>.
        </Text>
      }
    >
      <SignUpForm next={next} />
    </AuthShell>
  );
}
