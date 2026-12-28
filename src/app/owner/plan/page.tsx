import type { Metadata } from "next";
import { PlanApp } from "@/components/business/PlanApp";
import { ReadOnlyDemo } from "@/components/business/ReadOnlyDemo";
import { StaffShell } from "@/components/StaffShell";
import { subscriptionState, trialDaysLeft } from "@/domain";
import { staffPage } from "@/server/pages";
import { businessView } from "@/server/store";

export const metadata: Metadata = { title: "Plan" };
export const dynamic = "force-dynamic";

export default async function PlanPage() {
  const { staff, shell } = await staffPage("subscription:manage", "/owner/plan");
  const { organization, subscription } = await businessView(staff.organizationId);
  const now = new Date().getTime();
  const state = subscriptionState(subscription, now);
  return (
    <StaffShell {...shell} title="Plan" description={`What ${organization.name} is on, and what each plan includes today.`}>
      {shell.isDemo ? <ReadOnlyDemo what="the plan" /> : null}
      <PlanApp
        plan={subscription.plan}
        state={state}
        daysLeft={trialDaysLeft(subscription, now)}
        endsAt={state === "trialing" ? subscription.trialEndsAt : subscription.currentPeriodEnd}
        business={organization.name}
        isReadOnly={shell.isDemo}
      />
    </StaffShell>
  );
}
