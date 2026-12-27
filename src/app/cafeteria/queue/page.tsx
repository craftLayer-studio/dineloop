import type { Metadata } from "next";
import { CafeteriaQueueApp } from "@/components/CafeteriaQueueApp";
import { StaffShell } from "@/components/StaffShell";
import { staffPage } from "@/server/pages";
import { cafeteriaSiteView } from "@/server/store";

export const metadata: Metadata = { title: "Cafeteria queue" };
export const dynamic = "force-dynamic";

export default async function CafeteriaQueuePage() {
  const { shell } = await staffPage("kitchen:view", "/cafeteria/queue");
  const site = await cafeteriaSiteView();
  return (
    <StaffShell
      {...shell}
      restaurant={site.site.name}
      title="Cafeteria queue"
      description="Pickup tokens by counter. Demo campus data."
    >
      <CafeteriaQueueApp />
    </StaffShell>
  );
}
