import type { Metadata } from "next";
import { CustomersApp } from "@/components/CustomersApp";
import { StaffShell } from "@/components/StaffShell";
import { staffPage } from "@/server/pages";

export const metadata: Metadata = { title: "Customers" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const { shell } = await staffPage("customers:view", "/owner/customers");
  return (
    <StaffShell {...shell} title="Customers" description="Guests who shared their number at the table.">
      <CustomersApp />
    </StaffShell>
  );
}
