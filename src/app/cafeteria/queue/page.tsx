import type { Metadata } from "next";
import { CafeteriaQueueApp } from "@/components/CafeteriaQueueApp";
import { CafeteriaSetupMessage } from "@/components/CafeteriaSetupMessage";
import { StaffShell } from "@/components/StaffShell";
import { staffPage } from "@/server/pages";
import { cafeteriaSiteView, StoreError } from "@/server/store";

export const metadata: Metadata = { title: "Cafeteria queue" };
export const dynamic = "force-dynamic";

export default async function CafeteriaQueuePage() {
  const { shell } = await staffPage("kitchen:view", "/cafeteria/queue");
  let site: Awaited<ReturnType<typeof cafeteriaSiteView>>;
  try {
    site = await cafeteriaSiteView();
  } catch (err) {
    if (err instanceof StoreError && err.status === 404) {
      return <CafeteriaSetupMessage missing reloadHref="/cafeteria/queue" />;
    }
    throw err;
  }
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
