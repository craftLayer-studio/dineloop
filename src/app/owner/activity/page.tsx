import type { Metadata } from "next";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { ActivityList } from "@/components/business/ActivityList";
import { StaffShell } from "@/components/StaffShell";
import { Panel } from "@/components/ui/Panel";
import { staffPage } from "@/server/pages";
import { businessView, listAudit, listTablesWithTokens, ownerMenu, teamView } from "@/server/store";

export const metadata: Metadata = { title: "Activity" };
export const dynamic = "force-dynamic";

const SHOWN = 100;

export default async function ActivityPage() {
  const { staff, shell } = await staffPage("audit:view", "/owner/activity");
  const [rows, team, business, tables, menu] = await Promise.all([
    listAudit(staff.organizationId, SHOWN),
    teamView(staff.organizationId),
    businessView(staff.organizationId),
    listTablesWithTokens(staff.restaurantId),
    ownerMenu(staff.restaurantId),
  ]);
  const names = Object.fromEntries([
    ...tables.map((t) => [t.id, t.label]),
    ...menu.items.map((i) => [i.id, i.name]),
    ...team.members.map((m) => [m.id, m.name]),
  ]);
  return (
    <StaffShell
      {...shell}
      title="Activity"
      description={`The last ${SHOWN} changes to money, the menu, tables, access and settings. Entries cannot be edited or deleted.`}
    >
      {rows.length === 0 ? (
        <Panel>
          <EmptyState headingLevel={2} title="Nothing recorded yet" description="Change a price or confirm a payment and it shows up here with a name and a time." />
        </Panel>
      ) : (
        <ActivityList rows={rows} names={names} outlets={Object.fromEntries(business.outlets.map((o) => [o.id, o.name]))} />
      )}
    </StaffShell>
  );
}
