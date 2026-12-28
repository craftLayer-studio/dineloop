import type { Metadata } from "next";
import { SettingsForm } from "@/components/SettingsForm";
import { StaffShell } from "@/components/StaffShell";
import { allows } from "@/domain";
import { staffPage } from "@/server/pages";
import { businessView, outletProfile } from "@/server/store";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { staff, restaurant, shell } = await staffPage("settings:edit", "/owner/settings");
  const [outlet, business] = await Promise.all([
    outletProfile(staff.restaurantId),
    allows(staff, "outlet:manage") ? businessView(staff.organizationId) : undefined,
  ]);
  return (
    <StaffShell {...shell} title="Settings" description="Each part saves on its own.">
      <SettingsForm
        bill={{ googleReviewUrl: restaurant.googleReviewUrl ?? "", taxPercent: restaurant.taxPercent, upiVpa: restaurant.upiVpa }}
        outlet={outlet}
        business={business?.organization}
        isDemo={shell.isDemo}
      />
    </StaffShell>
  );
}
