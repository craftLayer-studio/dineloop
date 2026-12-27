import type { Metadata } from "next";
import { InstitutionApp } from "@/components/InstitutionApp";
import { StaffShell } from "@/components/StaffShell";
import { staffPage } from "@/server/pages";
import { cafeteriaSiteView } from "@/server/store";

export const metadata: Metadata = { title: "Institution" };
export const dynamic = "force-dynamic";

export default async function InstitutionPage() {
  const { shell } = await staffPage("owner:view", "/institution");
  const site = await cafeteriaSiteView();
  return (
    <StaffShell
      {...shell}
      restaurant={site.site.name}
      title="Institution report"
      description="Orders, subsidy spend and outlet mix since midnight IST."
    >
      <InstitutionApp />
    </StaffShell>
  );
}
