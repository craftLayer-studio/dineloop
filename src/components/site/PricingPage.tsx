"use client";

import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { CheckIcon } from "@heroicons/react/24/outline";
import { formatINR, PLAN_IDS, PLANS, TRIAL_DAYS } from "@/domain";
import { mailto } from "./links";
import page from "./pages.module.css";
import { PageIntro, PlanCards, Questions, Section } from "./parts";
import { SiteShell } from "./SiteShell";
import css from "./site.module.css";

/** true = included, false = not included, text = what applies. Order: Starter, Growth, Pro. */
type Cell = boolean | string;
type Row = [label: string, starter: Cell, growth: Cell, pro: Cell];

const same = (label: string, value: Cell = true): Row => [label, value, value, value];
const prices = (pick: "monthly" | "yearly") => PLAN_IDS.map((id) => formatINR(PLANS[id][pick])) as [string, string, string];

const GROUPS: { title: string; rows: Row[] }[] = [
  {
    title: "Price, before GST",
    rows: [
      ["A month", ...prices("monthly")],
      ["A year", ...prices("yearly")],
      ["Outlets", "1", "1", "Price is per outlet"],
      same("Commission", "None"),
    ],
  },
  {
    title: "Running the table",
    rows: [
      same("QR menu and ordering"),
      same("Kitchen display"),
      same("Waiter floor and calls"),
      same("GST bill, tip and split"),
      same("UPI to your own ID"),
      same("Tables, orders and staff", "No limit"),
    ],
  },
  {
    title: "Running the business",
    rows: [same("Staff roles"), same("Activity log"), same("Sales reports and CSV"), ["Switch between outlets", false, false, true]],
  },
  {
    title: "Bringing guests back",
    rows: [
      same("Customer list with consent"),
      same("Review alerts and Google link"),
      ["Stamps and the ₹150 reward", false, true, true],
      ["Reward wheel and coupons", false, true, true],
      ["WhatsApp campaigns", false, "Not live yet", "Not live yet"],
    ],
  },
];

const QUESTIONS = [
  {
    q: "How do I pay for a plan?",
    a: "Online checkout for plans is not connected yet. Write to us when you want to continue after the trial. We agree the plan with you and set it on your account. Nothing is charged automatically.",
  },
  {
    q: `What happens after ${TRIAL_DAYS} days if I do nothing?`,
    a: "You are not charged. Guests can still order and your data stays. Stamps, the reward wheel and campaigns pause until you are on a plan that includes them.",
  },
  { q: "What does GST add?", a: "Prices are before 18% GST. Growth at ₹2,499 a month comes to ₹2,948.82 with GST." },
  { q: "Is a yearly plan cheaper?", a: "Yes. A year costs about the same as ten months." },
  { q: "Can I change plans later?", a: "Yes. Write to us and we change it on your account. Nothing is deleted when you move to a smaller plan." },
  { q: "Do you take a share of guest payments?", a: "No. Guests pay your UPI ID or your counter. The money never passes through DineLoop." },
];

function CellValue({ value }: { value: Cell }) {
  if (typeof value === "string") return value;
  return value ? (
    <>
      <CheckIcon aria-hidden="true" strokeWidth={2.4} />
      <span className={page.srOnly}>Included</span>
    </>
  ) : (
    <span className={page.none}>No</span>
  );
}

function Comparison() {
  return (
    <table className={page.compare}>
      <caption className={page.srOnly}>What each plan includes</caption>
      <colgroup>
        <col />
        <col span={3} />
      </colgroup>
      <thead>
        <tr>
          <th scope="col">
            <span className={page.srOnly}>Feature</span>
          </th>
          {PLAN_IDS.map((id) => (
            <th key={id} scope="col">
              {PLANS[id].name}
            </th>
          ))}
        </tr>
      </thead>
      {GROUPS.map((group) => (
        <tbody key={group.title}>
          <tr className={page.compareGroup}>
            <th colSpan={4} scope="rowgroup">
              {group.title}
            </th>
          </tr>
          {group.rows.map(([label, ...cells]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {cells.map((value, i) => (
                <td key={PLAN_IDS[i]}>
                  <CellValue value={value} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}

export function PricingPage() {
  return (
    <SiteShell>
      <PageIntro
        title="A flat price. No cut of your bills."
        lead={`Every new account runs on Growth for ${TRIAL_DAYS} days, with no card and nothing to pay. Choose a plan when you know what you need.`}
      />
      <VStack as="section" aria-labelledby="plans-h" className={css.wrap}>
        <h2 id="plans-h" className={page.srOnly}>
          Plans
        </h2>
        <PlanCards />
      </VStack>

      <Section id="compare" title="Line by line">
        <Comparison />
      </Section>

      <VStack className={css.wrap}>
        <VStack className={`${css.tile} ${css.butter}`} gap={4}>
          <h2 className={css.h3}>Plan checkout is not online yet</h2>
          <Text type="large" color="inherit" className={css.measure}>
            You can start the trial yourself today. To move to a paid plan, write to us and we set it up with you.
          </Text>
          <HStack gap={3} wrap="wrap">
            <Button label="Start free" variant="primary" href="/auth/sign-up" className={css.cta} />
            <Button label="Write about a plan" variant="secondary" href={mailto("DineLoop plan")} className={css.cta} />
          </HStack>
        </VStack>
      </VStack>

      <Section id="questions" title="Billing questions">
        <Questions items={QUESTIONS} />
      </Section>
    </SiteShell>
  );
}
