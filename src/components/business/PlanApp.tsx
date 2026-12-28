"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { ChatBubbleLeftRightIcon, PauseCircleIcon } from "@heroicons/react/24/outline";
import { formatINR, PLAN_IDS, PLANS, type PlanId, type SubscriptionState } from "@/domain";
import { CONTACT_EMAIL } from "../site/links";
import { PLAN_COPY, Ticks } from "../site/parts";
import { Bento, Figure, Panel } from "../ui/Panel";
import app from "../ui/app.module.css";
import css from "./business.module.css";

const STATE_LABEL: Record<SubscriptionState, string> = {
  trialing: "Free trial",
  trial_ended: "Trial ended",
  active: "Active",
  past_due: "Payment due",
  cancelled: "Cancelled",
};

const day = (ms: number) => new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

function askFor(plan: string, business: string): string {
  const subject = encodeURIComponent(`Start ${plan} for ${business}`);
  const body = encodeURIComponent(`We would like to start the ${plan} plan for ${business}.\n\nMonthly or yearly:\nGSTIN for the invoice:\n`);
  return `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
}

/** The plan as it is saved, what a lapse would pause, and how to start a plan while there is no online checkout. */
export function PlanApp({
  plan,
  state,
  daysLeft,
  endsAt,
  business,
  isReadOnly,
}: {
  plan: PlanId;
  state: SubscriptionState;
  daysLeft: number;
  /** When the trial or the paid period ends. */
  endsAt?: number;
  business: string;
  isReadOnly: boolean;
}) {
  const lapsed = state === "trial_ended" || state === "cancelled";
  return (
    <Bento>
      <Panel tone="ink" span={3}>
        {state === "trialing" ? (
          <Figure big value={String(daysLeft)} label={daysLeft === 1 ? "day left in your trial" : "days left in your trial"} note={endsAt ? `Until ${day(endsAt)}, with everything in ${PLANS[plan].name}.` : undefined} />
        ) : (
          <Figure big value={PLANS[plan].name} label={STATE_LABEL[state]} note={endsAt ? `Paid until ${day(endsAt)}.` : undefined} />
        )}
      </Panel>
      <Panel title={lapsed ? "What is paused now" : "If a plan runs out"} icon={PauseCircleIcon} tone={lapsed ? "blush" : "white"} span={3}>
        <Text color="inherit" className={app.measure}>
          {lapsed ? "Loyalty stamps, the reward wheel, campaigns and adding outlets are paused." : "Loyalty stamps, the reward wheel, campaigns and adding outlets pause until you pick a plan."}
        </Text>
        <Text color="inherit" className={app.measure}>
          Guests can always scan, order and pay. Menus, bills, customers and reports stay, and nothing is deleted.
        </Text>
      </Panel>
      {PLAN_IDS.map((id) => {
        const p = PLANS[id];
        const isCurrent = id === plan && !lapsed && state !== "trialing";
        return (
          <Panel
            key={id}
            title={p.name}
            tone={id === plan ? "butter" : "white"}
            span={2}
            action={isCurrent ? <Badge label="Your plan" variant="green" /> : state === "trialing" && id === plan ? <Badge label="On trial" variant="neutral" /> : undefined}
          >
            <VStack gap={1}>
              <p className={css.price}>{formatINR(p.monthly)}</p>
              <Text color="inherit">
                a month{p.perOutlet ? " per outlet" : ""}, or {formatINR(p.yearly)} a year. GST extra.
              </Text>
            </VStack>
            <Ticks items={PLAN_COPY[id].includes} />
            {isReadOnly || (isCurrent && state !== "past_due") ? null : <Button label={isCurrent ? `Renew ${p.name}` : `Ask for ${p.name}`} variant={id === plan ? "primary" : "secondary"} href={askFor(p.name, business)} />}
          </Panel>
        );
      })}
      <Panel title="How to start a plan" icon={ChatBubbleLeftRightIcon} span={6}>
        <Text className={app.measure}>
          There is no online checkout yet. Write to {CONTACT_EMAIL} with the plan you want. We reply with how to pay and switch the plan on once it is paid. Nothing is charged
          automatically, and to stop a plan you write to the same address.
        </Text>
      </Panel>
    </Bento>
  );
}
