import type { Metadata } from "next";
import { StaffApp } from "@/components/StaffApp";
import { StaffShell } from "@/components/StaffShell";
import { can, canSetStatus } from "@/domain";
import { staffPage } from "@/server/pages";

export const metadata: Metadata = { title: "Floor" };
export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const { staff, shell } = await staffPage("floor:view", "/staff");
  return (
    <StaffShell {...shell} title="Floor" description="Calls, bills, orders and tables. Updates on its own.">
      <StaffApp canCollect={can(staff.role, "payments:collect")} canMove={canSetStatus(staff.role, "served")} />
    </StaffShell>
  );
}
