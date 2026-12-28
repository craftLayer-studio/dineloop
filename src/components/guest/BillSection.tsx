"use client";

import { useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { amountPaid, canRevise, formatINR, isFullyPaid, MAX_SPLIT, TIP_PRESETS, type Bill } from "@/domain";
import { postJson } from "@/lib/live";
import type { GuestView } from "@/server/store";
import { CouponCard, PhoneCapture } from "../GuestGrowth";
import { BillSlip } from "./BillSlip";
import css from "./guest.module.css";
import { sumShares } from "./logic";
import { PaidSection } from "./PaidSection";
import { PayCard } from "./PayCard";
import { QtyStepper } from "./QtyStepper";
import { useApiBase, type Run } from "./visit";

export function BillSection({
  view,
  refused,
  busy,
  run,
  onNewVisit,
  onMenu,
}: {
  view: GuestView;
  /** Shares staff could not find the money for. */
  refused: number[];
  busy: boolean;
  run: Run;
  onNewVisit: () => void;
  onMenu: () => void;
}) {
  const base = useApiBase();
  const { bill } = view;

  if (bill && isFullyPaid(bill)) {
    return <PaidSection view={view} bill={bill} base={base} busy={busy} run={run} onNewVisit={onNewVisit} />;
  }
  if (!view.orders.some((o) => o.status !== "cancelled")) {
    return (
      <VStack className={css.tile}>
        <h2 className={css.sheetTitle}>Nothing to pay yet</h2>
        <Text>Your bill appears here once you have ordered.</Text>
        <Button label="Browse the menu" variant="primary" size="lg" onClick={onMenu} />
      </VStack>
    );
  }

  const revise = (tipPercent: number, splitCount: number) => postJson(`${base}/bill`, { sessionId: view.session.id, tipPercent, splitCount });
  const revisable = !bill || canRevise(bill);
  return (
    <VStack as="section" aria-label="Bill" gap={4}>
      {bill ? (
        <>
          <BillStatus bill={bill} />
          <BillSlip bill={bill} />
        </>
      ) : null}
      {revisable ? (
        <>
          <TipAndSplit view={view} busy={busy} onSave={(tip, split) => run(() => revise(tip, split), bill ? "Bill updated." : "Here is your bill.")} />
          <CouponCard
            view={view}
            base={base}
            busy={busy}
            run={run}
            onApplied={() => (bill ? revise(bill.summary.tipPercent, bill.parts.length) : Promise.resolve())}
          />
        </>
      ) : null}
      {bill && sumShares(bill, "due") > 0 ? <PayCard view={view} bill={bill} refused={refused} busy={busy} run={run} /> : null}
      <PhoneCapture view={view} base={base} busy={busy} run={run} />
    </VStack>
  );
}

/** The one figure that matters now: what is left to pay, or what staff are checking. */
function BillStatus({ bill }: { bill: Bill }) {
  const due = sumShares(bill, "due");
  const checking = sumShares(bill, "checking");
  const paid = amountPaid(bill);
  const isWaiting = due === 0 && checking > 0;
  const notes = [
    paid > 0 ? `${formatINR(paid)} paid.` : "",
    !isWaiting && checking > 0 ? `${formatINR(checking)} is waiting for staff to check.` : "",
    isWaiting ? "Nothing more to do. This page changes when staff confirm the money arrived." : "",
  ].filter(Boolean);
  return (
    <VStack className={`${css.tile} ${css.ink}`} role="status">
      <Text color="inherit">{isWaiting ? "Waiting for staff to check" : "To pay"}</Text>
      <p className={css.figure}>{formatINR(isWaiting ? checking : due)}</p>
      {notes.length > 0 ? <Text className={css.soft}>{notes.join(" ")}</Text> : null}
    </VStack>
  );
}

function TipAndSplit({ view, busy, onSave }: { view: GuestView; busy: boolean; onSave: (tipPercent: number, splitCount: number) => Promise<boolean> }) {
  const { bill } = view;
  // Only what this phone changed is kept here, so another phone's tip or split shows up instead of being undone.
  const [edited, setEdited] = useState<{ tipPercent?: number; splitCount?: number }>({});
  const tipPercent = edited.tipPercent ?? bill?.summary.tipPercent ?? 0;
  const splitCount = edited.splitCount ?? bill?.parts.length ?? 1;
  const setTipPercent = (value: number) => setEdited((e) => ({ ...e, tipPercent: value }));
  const setSplitCount = (value: number) => setEdited((e) => ({ ...e, splitCount: value }));
  const unconfirmed = view.orders.some((o) => o.status === "placed");
  const changed = !bill || bill.summary.tipPercent !== tipPercent || bill.parts.length !== splitCount;
  return (
    <VStack className={css.tile}>
      <h2 className={css.tileTitle}>Tip and split</h2>
      <VStack gap={2}>
        <Text type="label">Tip for the staff</Text>
        <ToggleButtonGroup
          label="Tip for the staff"
          className={css.choices}
          value={String(tipPercent)}
          onChange={(v) => v !== null && setTipPercent(Number(v))}
        >
          {TIP_PRESETS.map((p) => (
            <ToggleButton key={p} value={String(p)} label={p === 0 ? "No tip" : `${p}%`} />
          ))}
        </ToggleButtonGroup>
      </VStack>
      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <Text type="label">Split between</Text>
        <QtyStepper
          label="People sharing the bill"
          value={splitCount}
          unit={splitCount === 1 ? "person" : "people"}
          canLess={splitCount > 1}
          canMore={splitCount < MAX_SPLIT}
          onLess={() => setSplitCount(splitCount - 1)}
          onMore={() => setSplitCount(splitCount + 1)}
        />
      </HStack>
      {unconfirmed ? (
        <Banner
          status="info"
          title="A waiter still has to confirm your order"
          description="You can get the bill once it is confirmed."
          collapsible={false}
        >
          {view.restaurant.isDemo ? (
            <Text type="supporting">
              Demo: confirm it yourself on the{" "}
              <Link href="/login?as=waiter&next=/staff" target="_blank">
                waiter&apos;s floor screen
              </Link>
              .
            </Text>
          ) : null}
        </Banner>
      ) : null}
      <Button
        label={bill ? "Update bill" : "Get the bill"}
        variant={bill ? "secondary" : "primary"}
        size="lg"
        width="100%"
        isLoading={busy}
        isDisabled={unconfirmed || !changed}
        onClick={async () => {
          if (await onSave(tipPercent, splitCount)) setEdited({});
        }}
      />
    </VStack>
  );
}
