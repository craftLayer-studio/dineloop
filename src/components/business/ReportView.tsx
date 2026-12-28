"use client";

import { useRouter } from "next/navigation";
import { useTransition, type AnchorHTMLAttributes } from "react";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { ArrowDownTrayIcon, BanknotesIcon, CreditCardIcon, TrophyIcon } from "@heroicons/react/24/outline";
import { formatINR, PAYMENT_METHOD_LABELS } from "@/domain";
import type { SalesReport } from "@/server/store";
import { Bento, Figure, Panel, ShareBar } from "../ui/Panel";
import app from "../ui/app.module.css";
import { WeekBars } from "../ui/WeekBars";
import css from "./business.module.css";

const LONG_RANGE = 90;

/** A plain link: the file comes from an API route, so the router must not fetch it as a page. */
function DownloadLink(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...props} download />;
}

/** Range picker and download, above every tile because they apply to all of them. */
export function ReportActions({ days, ranges }: { days: number; ranges: readonly number[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <>
      <SegmentedControl
        label="Days to report"
        value={String(days)}
        isDisabled={pending}
        onChange={(v) => startTransition(() => router.push(`/owner/reports?days=${v}`))}
      >
        {ranges.map((r) => (
          <SegmentedControlItem key={r} value={String(r)} label={`${r} days`} />
        ))}
      </SegmentedControl>
      <Button
        label="Download CSV"
        variant="secondary"
        icon={<Icon icon={ArrowDownTrayIcon} />}
        as={DownloadLink}
        href={`/api/owner/reports?days=${days}`}
      />
    </>
  );
}

export function ReportView({ report }: { report: SalesReport }) {
  if (report.collected === 0 && report.topDishes.length === 0) {
    return (
      <Panel>
        <EmptyState headingLevel={2} title="No sales in these days" description="The report fills in as soon as a payment is confirmed." />
      </Panel>
    );
  }
  const topMethod = Math.max(...report.byMethod.map((m) => m.amount), 1);
  const topDish = Math.max(...report.topDishes.map((d) => d.sales), 1);
  const chart = <WeekBars days={report.daily} caption={`Money collected per day, last ${report.days} days`} height={220} />;
  return (
    <Bento>
      <Panel title="Collected" icon={BanknotesIcon} span={4} action={<Text weight="semibold" className={app.figureSmall}>{formatINR(report.collected)}</Text>}>
        {report.days >= LONG_RANGE ? (
          <div className={css.chartScroll} tabIndex={0} role="group" aria-label="Chart, scrolls sideways">
            <div className={css.chartWide}>{chart}</div>
          </div>
        ) : (
          chart
        )}
      </Panel>
      <Panel tone="ink" span={2}>
        <Figure big value={formatINR(report.averageBill)} label="Average paid bill" note={`${report.paidBills} ${report.paidBills === 1 ? "bill" : "bills"} fully paid`} />
        <dl className={css.amounts}>
          {[
            ["GST", report.gst],
            ["Tips", report.tips],
            ["Discounts", report.discounts],
          ].map(([label, amount]) => (
            <div key={label} className={app.row}>
              <dt>{label}</dt>
              <dd>{formatINR(Number(amount))}</dd>
            </div>
          ))}
        </dl>
      </Panel>
      <Panel title="How guests paid" icon={CreditCardIcon} tone="mint" span={2}>
        {report.byMethod.length === 0 ? <Text color="inherit">No confirmed payments yet.</Text> : null}
        {report.byMethod.map((m) => (
          <ShareBar key={m.method} label={`${PAYMENT_METHOD_LABELS[m.method]}, ${m.payments}`} value={formatINR(m.amount)} share={m.amount / topMethod} />
        ))}
      </Panel>
      <Panel title="Dishes that earned the most" icon={TrophyIcon} tone="butter" span={4}>
        <div className={css.dishes}>
          {report.topDishes.map((d) => (
            <ShareBar key={d.name} label={`${d.name}, ${d.qty} sold`} value={formatINR(d.sales)} share={d.sales / topDish} />
          ))}
        </div>
      </Panel>
      <VStack className={app.span6}>
        <HStack>
          <Text type="supporting" className={app.measure}>
            Collected counts confirmed payments by the day they came in. Average, GST, tips and discounts count fully paid bills by the day the bill was made. Dish sales are menu
            prices before GST and discounts, without cancelled orders. Days follow Indian time.
          </Text>
        </HStack>
      </VStack>
    </Bento>
  );
}
