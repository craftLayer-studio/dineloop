import type { Metadata } from "next";
import { KitchenApp } from "@/components/KitchenApp";
import { StaffShell } from "@/components/StaffShell";
import { DarkTheme } from "@/app/providers";
import { staffPage } from "@/server/pages";

export const metadata: Metadata = { title: "Kitchen" };
export const dynamic = "force-dynamic";

export default async function KitchenPage() {
  const { shell } = await staffPage("kitchen:view", "/kitchen");
  return (
    <DarkTheme>
      <StaffShell {...shell} title="Kitchen" description="Oldest tickets first. Late tickets rise to the top of each station.">
        <KitchenApp />
      </StaffShell>
    </DarkTheme>
  );
}
