import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { signOutAccount } from "@/app/auth/sign-in/actions";
import css from "@/components/business/business.module.css";
import { OutletPicker } from "@/components/business/OutletPicker";
import app from "@/components/ui/app.module.css";
import { Brand } from "@/components/ui/Brand";
import { currentAccount } from "@/server/session";
import { workspacesFor } from "@/server/store";

export const metadata: Metadata = { title: "Your outlets", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function OutletsOfAccountPage({ searchParams }: PageProps<"/app">) {
  const account = await currentAccount();
  if (!account) redirect("/auth/sign-in?next=/app");
  const [workspaces, sp] = await Promise.all([workspacesFor(account.id), searchParams]);
  if (workspaces.length === 0) redirect("/app/new");
  return (
    <VStack className={css.frame}>
      <VStack as="header">
        <HStack className={css.frameBar}>
          <Link href="/" color="primary" aria-label="DineLoop home">
            <Brand />
          </Link>
          <HStack gap={2} vAlign="center">
            <Button label="Account" variant="ghost" href="/account" />
            <form action={signOutAccount}>
              <Button type="submit" label="Sign out" variant="ghost" />
            </form>
          </HStack>
        </HStack>
      </VStack>
      <VStack as="main" id="main" gap={8} className={css.frameBody}>
        {sp.denied ? (
          <Banner status="warning" title="Your role there cannot open that screen" description="Ask an owner to change your access, or open another outlet." />
        ) : null}
        <HStack gap={4} hAlign="between" vAlign="end" wrap="wrap">
          <VStack gap={2}>
            <h1 className={app.pageTitle}>Where are you working today?</h1>
            <Text color="secondary">Signed in as {account.email}.</Text>
          </VStack>
          <Button label="Add another business" variant="secondary" href="/app/new" />
        </HStack>
        <OutletPicker workspaces={workspaces} />
      </VStack>
    </VStack>
  );
}
