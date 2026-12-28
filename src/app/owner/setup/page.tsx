import type { Metadata } from "next";
import { ReadOnlyDemo } from "@/components/business/ReadOnlyDemo";
import { SetupApp } from "@/components/business/SetupApp";
import { StaffShell } from "@/components/StaffShell";
import { canPublish, setupSteps } from "@/domain";
import { staffPage } from "@/server/pages";
import { listTablesWithTokens, outletSetup } from "@/server/store";

export const metadata: Metadata = { title: "Setup" };
export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const { staff, shell } = await staffPage("outlet:manage", "/owner/setup");
  const [setup, tables] = await Promise.all([outletSetup(staff.restaurantId), listTablesWithTokens(staff.restaurantId)]);
  return (
    <StaffShell {...shell} title="Setup" description="Your progress is saved after every step, so you can stop and come back.">
      {shell.isDemo ? <ReadOnlyDemo what="setup" /> : null}
      <SetupApp
        steps={setupSteps(setup)}
        status={setup.status}
        ready={canPublish(setup)}
        guestLink={tables[0] ? `/t/${tables[0].qrToken}` : undefined}
        isReadOnly={shell.isDemo}
      />
    </StaffShell>
  );
}
