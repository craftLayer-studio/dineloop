import type { Metadata } from "next";
import { LoyaltyApp } from "@/components/LoyaltyApp";
import { StaffShell } from "@/components/StaffShell";
import { allows, hasFeature } from "@/domain";
import { staffPage } from "@/server/pages";
import { businessView } from "@/server/store";

export const metadata: Metadata = { title: "Loyalty and games" };
export const dynamic = "force-dynamic";

const loyaltyRuns = async (organizationId: string) => hasFeature((await businessView(organizationId)).subscription, "loyalty", Date.now());

export default async function LoyaltyPage() {
  const { staff, shell } = await staffPage("customers:view", "/owner/loyalty");
  const isPaused = !(await loyaltyRuns(staff.organizationId));
  return (
    <StaffShell {...shell} title="Loyalty and games" description="The stamp card and the wheel that give guests a reason to return.">
      <LoyaltyApp isPaused={isPaused} canChangePlan={allows(staff, "subscription:manage")} />
    </StaffShell>
  );
}
