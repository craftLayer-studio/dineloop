import type { Metadata } from "next";
import { MenuEditor } from "@/components/MenuEditor";
import { StaffShell } from "@/components/StaffShell";
import { staffPage } from "@/server/pages";

export const metadata: Metadata = { title: "Menu" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const { shell } = await staffPage("menu:edit", "/owner/menu");
  return (
    <StaffShell {...shell} title="Menu" description="Prices and sold-out marks reach guest phones within seconds.">
      <MenuEditor />
    </StaffShell>
  );
}
