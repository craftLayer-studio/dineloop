import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { signOutAccount } from "@/app/auth/sign-in/actions";
import { AuthShell } from "@/components/AuthShell";
import { AcceptInvitation } from "@/components/business/AcceptInvitation";
import { ROLE_LABELS, ROLE_SUMMARIES } from "@/domain";
import { withNext } from "@/lib/next-path";
import { currentAccount } from "@/server/session";
import { invitationByToken, StoreError } from "@/server/store";

export const metadata: Metadata = { title: "Invitation", robots: { index: false } };
export const dynamic = "force-dynamic";

async function openInvitation(token: string) {
  try {
    return await invitationByToken(token);
  } catch (err) {
    if (err instanceof StoreError) return undefined;
    throw err;
  }
}

export default async function InvitationPage({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  const [invitation, account] = await Promise.all([openInvitation(token), currentAccount()]);
  if (!invitation) {
    return (
      <AuthShell title="This invitation is closed" description="It expired, was cancelled or has already been used. Ask the person who sent it for a new link.">
        <HStack>
          <Button label={account ? "Your outlets" : "Sign in"} variant="primary" href={account ? "/app" : "/auth/sign-in"} />
        </HStack>
      </AuthShell>
    );
  }
  const path = `/invite/${token}`;
  const matches = account?.email.trim().toLowerCase() === invitation.email;
  return (
    <AuthShell
      title={`Join ${invitation.organizationName}`}
      description={`You are invited as ${ROLE_LABELS[invitation.role].toLowerCase()}. ${ROLE_SUMMARIES[invitation.role]}`}
    >
      <VStack gap={5}>
        <Text>
          This invitation is for <Text weight="semibold">{invitation.email}</Text>. Only that email can use it.
        </Text>
        {!account ? (
          <HStack gap={2} wrap="wrap">
            <Button label="Create an account" variant="primary" size="lg" href={withNext("/auth/sign-up", path)} />
            <Button label="I have an account" variant="secondary" size="lg" href={withNext("/auth/sign-in", path)} />
          </HStack>
        ) : matches ? (
          <AcceptInvitation token={token} business={invitation.organizationName} email={invitation.email} />
        ) : (
          <VStack gap={3}>
            <Text>You are signed in as {account.email}, which is a different email.</Text>
            <form action={signOutAccount}>
              <input type="hidden" name="next" value={path} />
              <Button type="submit" label="Sign out and use the invited email" variant="primary" />
            </form>
          </VStack>
        )}
      </VStack>
    </AuthShell>
  );
}
