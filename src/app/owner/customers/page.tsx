import type { Metadata } from "next";
import { CustomersApp } from "@/components/CustomersApp";
import { StaffShell } from "@/components/StaffShell";
import { can } from "@/domain";
import { staffPage } from "@/server/pages";

export const metadata: Metadata = { title: "Customers" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const { staff, shell } = await staffPage("customers:view", "/owner/customers");
  return (
    <StaffShell {...shell} title="Customers" description="Guests who shared their number at the table.">
      <CustomersApp canSend={can(staff.role, "campaigns:send")} />
    </StaffShell>
  );
}
