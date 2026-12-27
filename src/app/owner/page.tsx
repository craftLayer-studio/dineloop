import type { Metadata } from "next";
import { OwnerApp } from "@/components/OwnerApp";
import { StaffShell } from "@/components/StaffShell";
import { staffPage } from "@/server/pages";

export const metadata: Metadata = { title: "Today" };
export const dynamic = "force-dynamic";

export default async function OwnerPage() {
  const { staff, restaurant, shell } = await staffPage("owner:view", "/owner");
  return (
    <StaffShell {...shell} title="Today" description={`${restaurant.name} · since midnight IST · refreshes every few seconds`}>
      <OwnerApp canReset={staff.role === "owner"} />
    </StaffShell>
  );
}
