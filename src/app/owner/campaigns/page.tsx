import type { Metadata } from "next";
import { CampaignsApp, type CampaignMode } from "@/components/CampaignsApp";
import { StaffShell } from "@/components/StaffShell";
import { allows, hasFeature } from "@/domain";
import { staffPage } from "@/server/pages";
import { businessView } from "@/server/store";

export const metadata: Metadata = { title: "Campaigns" };
export const dynamic = "force-dynamic";

async function campaignMode(organizationId: string, isDemo: boolean): Promise<CampaignMode> {
  const { subscription } = await businessView(organizationId);
  if (!hasFeature(subscription, "campaigns", Date.now())) return "not_in_plan";
  return isDemo ? "demo" : "not_connected";
}

export default async function Page() {
  const { staff, restaurant, shell } = await staffPage("campaigns:send", "/owner/campaigns");
  const mode = await campaignMode(staff.organizationId, restaurant.isDemo);
  return (
    <StaffShell {...shell} title="Campaigns" description="Offers to guests who said yes to them, and what came back.">
      <CampaignsApp mode={mode} restaurant={restaurant.name} canChangePlan={allows(staff, "subscription:manage")} />
    </StaffShell>
  );
}
