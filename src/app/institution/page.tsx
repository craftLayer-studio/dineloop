import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InstitutionApp } from "@/components/InstitutionApp";
import { StaffShell } from "@/components/StaffShell";
import { staffPage } from "@/server/pages";
import { cafeteriaSiteView, siteForOrganization, withTenant } from "@/server/store";

export const metadata: Metadata = { title: "Institution" };
export const dynamic = "force-dynamic";

export default async function InstitutionPage() {
  const { staff, shell } = await staffPage("campus:manage", "/institution");
  // Only the campus of this person's own business. A business without one has no such page.
  const siteId = await siteForOrganization(staff.organizationId);
  if (!siteId) notFound();
  const { site } = await withTenant({ siteId }, () => cafeteriaSiteView());
  return (
    <StaffShell {...shell} restaurant={site.name} title="Institution" description="Orders, subsidy and counters since midnight IST.">
      <InstitutionApp />
    </StaffShell>
  );
}
