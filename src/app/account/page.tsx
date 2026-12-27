import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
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
    <AuthShell
      title="Your account"
      description="This email session is stored by Neon Auth. Staff screens still use the demo phone sign-in."
      footer={
        <HStack hAlign="center" gap={3} wrap="wrap">
          <Link href="/auth/forgot-password" type="supporting">
            Reset password
          </Link>
          <Link href="/" type="supporting">
            Demo home
          </Link>
        </HStack>
      }
    >
      <VStack gap={4}>
        <VStack gap={1}>
          <Text>
            Signed in as <Text weight="semibold">{user.name || user.email}</Text>
          </Text>
          <Text color="secondary">{user.email}</Text>
        </VStack>

        <VStack gap={2}>
          <Heading level={2}>Explore</Heading>
          <Text color="secondary" type="supporting">
            Open a demo or staff phone sign-in. This email session stays on this device.
          </Text>
          <List hasDividers density="balanced" edge="flush">
            <ListItem
              label="Demo home"
              description="Juniper Kitchen tables, kitchen display, and owner views."
              endContent={<Button label="Open" variant="secondary" size="sm" href="/" />}
            />
            <ListItem
              label="Cafeteria demo"
              description="Campus counter ordering, pickup tokens, and meal rules."
              endContent={<Button label="Open" variant="secondary" size="sm" href="/cafeteria" />}
            />
            <ListItem
              label="Staff sign in"
              description="Phone OTP for kitchen, floor, and owner. Separate from this email account."
              endContent={<Button label="Open" variant="secondary" size="sm" href="/login" />}
            />
          </List>
        </VStack>

        <VStack gap={2}>
          <Heading level={2}>Email account</Heading>
          <Text color="secondary" type="supporting">
            Password reset uses the same Neon email flow as sign-in.
          </Text>
          <Button label="Forgot password" variant="secondary" href="/auth/forgot-password" width="100%" />
        </VStack>

        <form action={signOutAccount}>
          <Button type="submit" label="Sign out" variant="secondary" width="100%" />
        </form>
      </VStack>
    </AuthShell>
  );
}
