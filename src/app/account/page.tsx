import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { signOutAccount } from "@/app/auth/sign-in/actions";
import { AuthShell } from "@/components/AuthShell";
import { currentAccount } from "@/server/session";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const account = await currentAccount();
  if (!account) redirect("/auth/sign-in?next=/account");
  return (
    <AuthShell title="Your account">
      <VStack gap={5}>
        <VStack gap={0}>
          <Text type="large" weight="semibold">
            {account.name}
          </Text>
          <Text color="secondary">{account.email}</Text>
        </VStack>
        <HStack gap={2} wrap="wrap">
          <Button label="Your outlets" variant="primary" href="/app" />
          <Button label="Change password" variant="secondary" href="/auth/forgot-password" />
        </HStack>
        <Text color="secondary">Changing your password sends a reset link to your email.</Text>
        <form action={signOutAccount}>
          <Button type="submit" label="Sign out" variant="ghost" />
        </form>
      </VStack>
    </AuthShell>
  );
}
