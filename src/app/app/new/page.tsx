import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Link } from "@astryxdesign/core/Link";
import { HStack } from "@astryxdesign/core/Stack";
import { AuthShell } from "@/components/AuthShell";
import { NewBusinessForm } from "@/components/business/NewBusinessForm";
import { TRIAL_DAYS } from "@/domain";
import { currentAccount } from "@/server/session";
import { workspacesFor } from "@/server/store";

export const metadata: Metadata = { title: "New business", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function NewBusinessPage() {
  const account = await currentAccount();
  if (!account) redirect("/auth/sign-in?next=/app/new");
  const known = await workspacesFor(account.id);
  return (
    <AuthShell
      wide
      title="Name your restaurant"
      description={`Your menu and tables come next. The outlet stays a draft until you publish it, and your ${TRIAL_DAYS}-day trial starts today.`}
      footer={
        <HStack gap={4} wrap="wrap">
          {known.length > 0 ? <Link href="/app">Back to your outlets</Link> : null}
          <Link href="/account">Signed in as {account.email}</Link>
        </HStack>
      }
    >
      <NewBusinessForm />
    </AuthShell>
  );
}
