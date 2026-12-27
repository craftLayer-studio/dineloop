import type { Metadata } from "next";
import { LoyaltyApp } from "@/components/LoyaltyApp";
import { StaffShell } from "@/components/StaffShell";
import { staffPage } from "@/server/pages";

export const metadata: Metadata = { title: "Loyalty & games" };
export const dynamic = "force-dynamic";

export default async function LoyaltyPage() {
  const { shell } = await staffPage("customers:view", "/owner/loyalty");
  return (
    <StaffShell {...shell} title="Loyalty & games" description="The stamp card and the spin wheel that bring guests back.">
      <LoyaltyApp />
    </StaffShell>
  );
}
