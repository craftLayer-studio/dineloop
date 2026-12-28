"use client";

import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";

/** Shown where a feature is outside the current plan: what is paused, and where to change it. */
export function PlanNotice({ title, description, canChangePlan }: { title: string; description: string; canChangePlan: boolean }) {
  return (
    <Banner
      status="warning"
      title={title}
      description={canChangePlan ? description : `${description} Ask the owner to change the plan.`}
      collapsible={false}
      endContent={canChangePlan ? <Button label="See plans" size="sm" variant="secondary" href="/owner/plan" /> : undefined}
    />
  );
}
