import type { Metadata } from "next";
import { CampaignsApp } from "@/components/CampaignsApp";
import { StaffShell } from "@/components/StaffShell";
import { staffPage } from "@/server/pages";

export const metadata: Metadata = { title: "Campaigns" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const { shell } = await staffPage("campaigns:send", "/owner/campaigns");
  return (
    <StaffShell {...shell} title="Campaigns" description="WhatsApp offers to opted-in customers, with results.">
      <CampaignsApp />
    </StaffShell>
  );
}
