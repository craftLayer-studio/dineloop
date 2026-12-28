import type { Metadata } from "next";
import { StaffApp } from "@/components/StaffApp";
import { StaffShell } from "@/components/StaffShell";
import { staffPage } from "@/server/pages";

export const metadata: Metadata = { title: "Floor" };
export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const { shell } = await staffPage("floor:view", "/staff");
  return (
    <StaffShell {...shell} title="Floor" description="Calls, tables and open slips refresh on their own.">
      <StaffApp />
    </StaffShell>
  );
}
