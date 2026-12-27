import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { AuthShell } from "@/components/AuthShell";
import { signOutAccount } from "@/app/auth/sign-in/actions";
import { getAuth } from "@/lib/auth/server";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const { data: session } = await getAuth().getSession();
  if (!session?.user) redirect("/auth/sign-in");
  const user = session.user;
  return (
    <AuthShell title="Your account" description="This session is stored by Neon Auth and survives a reload.">
      <VStack gap={3}>
        <Text>
          Signed in as <Text weight="semibold">{user.name || user.email}</Text>
        </Text>
        <Text color="secondary">{user.email}</Text>
        <form action={signOutAccount}>
          <Button type="submit" label="Sign out" variant="secondary" width="100%" />
        </form>
        <Link href="/" type="supporting">
          Back to DineLoop
        </Link>
      </VStack>
    </AuthShell>
  );
}
