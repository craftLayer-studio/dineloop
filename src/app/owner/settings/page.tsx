import type { Metadata } from "next";
import { SettingsForm } from "@/components/SettingsForm";
import { StaffShell } from "@/components/StaffShell";
import { staffPage } from "@/server/pages";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { restaurant, shell } = await staffPage("settings:edit", "/owner/settings");
  return (
    <StaffShell {...shell} title="Settings" description={restaurant.name}>
      <SettingsForm
        googleReviewUrl={restaurant.googleReviewUrl ?? ""}
        taxPercent={restaurant.taxPercent}
        upiVpa={restaurant.upiVpa}
        isDemo={restaurant.isDemo}
      />
    </StaffShell>
  );
}
