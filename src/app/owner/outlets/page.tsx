import type { Metadata } from "next";
import { OutletsApp } from "@/components/business/OutletsApp";
import { ReadOnlyDemo } from "@/components/business/ReadOnlyDemo";
import { StaffShell } from "@/components/StaffShell";
import { canAddOutlet } from "@/domain";
import { staffPage } from "@/server/pages";
import { businessView } from "@/server/store";

export const metadata: Metadata = { title: "Outlets" };
export const dynamic = "force-dynamic";

export default async function OutletsPage() {
  const { staff, shell } = await staffPage("outlet:manage", "/owner/outlets");
  const { organization, outlets, subscription } = await businessView(staff.organizationId);
  return (
    <StaffShell {...shell} title="Outlets" description={`Every place ${organization.name} runs.`}>
      {shell.isDemo ? <ReadOnlyDemo what="outlets" /> : null}
      <OutletsApp
        outlets={outlets}
        currentId={staff.restaurantId}
        canAdd={canAddOutlet(subscription, outlets.length, new Date().getTime())}
        isReadOnly={shell.isDemo}
      />
    </StaffShell>
  );
}
