import type { Metadata } from "next";
import { CafeteriaSetupMessage } from "@/components/CafeteriaSetupMessage";
import { InstitutionApp } from "@/components/InstitutionApp";
import { StaffShell } from "@/components/StaffShell";
import { staffPage } from "@/server/pages";
import { cafeteriaSiteView, StoreError } from "@/server/store";

export const metadata: Metadata = { title: "Institution" };
export const dynamic = "force-dynamic";

export default async function InstitutionPage() {
  const { shell } = await staffPage("owner:view", "/institution");
  let site: Awaited<ReturnType<typeof cafeteriaSiteView>>;
  try {
    site = await cafeteriaSiteView();
  } catch (err) {
    if (err instanceof StoreError && err.status === 404) {
      return <CafeteriaSetupMessage missing reloadHref="/institution" />;
    }
    throw err;
  }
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
