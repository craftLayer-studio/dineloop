import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CafeteriaQueueApp } from "@/components/CafeteriaQueueApp";
import { can } from "@/domain";
import { StaffShell } from "@/components/StaffShell";
import { staffPage } from "@/server/pages";
import { cafeteriaSiteView, siteForOrganization, withTenant } from "@/server/store";

export const metadata: Metadata = { title: "Counter queue" };
export const dynamic = "force-dynamic";

export default async function CafeteriaQueuePage() {
  const { staff, shell } = await staffPage("campus:operate", "/cafeteria/queue");
  // Only the campus of this person's own business. A business without one has no such page.
  const siteId = await siteForOrganization(staff.organizationId);
  if (!siteId) notFound();
  const { site } = await withTenant({ siteId }, () => cafeteriaSiteView());
  return (
    <StaffShell {...shell} restaurant={site.name} title="Counter queue" description="Pickup tokens by counter. Updates on its own.">
      <CafeteriaQueueApp canCollect={can(staff.role, "payments:collect")} />
    </StaffShell>
  );
}
