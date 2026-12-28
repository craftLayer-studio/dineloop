"use client";

import { useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CAFETERIA_STATUS_LABELS, formatINR } from "@/domain";
import { useLive } from "@/lib/live";
import type { CafeteriaOrderView, CafeteriaOutletView, CafeteriaQuote } from "@/server/store";
import css from "./guest/guest.module.css";
import { Dock, DockAction, DockSummary } from "./guest/OrderBar";
import { QtyStepper } from "./guest/QtyStepper";
import { useCampusOrder } from "./guest/useCampusOrder";
import { FoodMark } from "./ui/FoodMark";

const DEMO_CAMPUS_ID = "EMP001";

/** Counter page of a campus cafeteria: pick dishes, see the meal benefit, collect with a token. */
export function CafeteriaGuestApp({ token }: { token: string }) {
  const live = useLive<CafeteriaOutletView>(`/api/c/${token}`);
  const isDemo = live.data?.site.isDemo ?? false;
  const [typedId, setTypedId] = useState<string>();
  const campusId = typedId ?? (isDemo ? DEMO_CAMPUS_ID : "");
  const { qty, count, bump, quote, placed, place, busy } = useCampusOrder(token, campusId);
  const quoted = quote.value;

  return (
    <VStack gap={0} className={css.guest}>
      <VStack as="header" className={css.header}>
        <VStack gap={2} className={css.column}>
          <HStack hAlign="between" vAlign="center" gap={3}>
            <Text type="supporting" color="secondary">
              {live.data ? `${isDemo ? "Demo counter" : live.data.outlet.vendorName}, ${live.data.site.name}` : "Opening the menu"}
            </Text>
            {isDemo ? (
              <Link href="/cafeteria" color="primary" className={css.quietLink}>
                All counters
              </Link>
            ) : null}
          </HStack>
          <h1 className={css.name}>{live.data?.outlet.name ?? "Counter"}</h1>
        </VStack>
      </VStack>

      <VStack as="main" id="main" gap={5} className={`${css.column} ${css.main}`}>
        {live.error ? <Banner status="warning" title={live.error} /> : null}
        {placed.error ? <Banner status="warning" title={placed.error} /> : null}
        {placed.order ? <PickupToken order={placed.order} isDemo={isDemo} /> : null}
        {live.data ? (
          <ul className={css.dishes} aria-label="Menu">
            {live.data.menu.map((item) => (
              <li key={item.id} className={`${css.dish} ${css.dishMiddle} ${item.available ? "" : css.dishGone}`}>
                <VStack gap={1}>
                  <HStack gap={2} vAlign="center">
                    <FoodMark veg={item.veg} />
                    <h2 className={css.dishName}>{item.name}</h2>
                    {!item.available && (qty[item.id] ?? 0) > 0 ? <span className={css.gone}>Sold out, take it off</span> : null}
                  </HStack>
                  <Text className={css.price}>{formatINR(item.pricePaise)}</Text>
                </VStack>
                {item.available || (qty[item.id] ?? 0) > 0 ? (
                  <QtyStepper
                    label={item.name}
                    value={qty[item.id] ?? 0}
                    canLess={(qty[item.id] ?? 0) > 0}
                    canMore={item.available}
                    onLess={() => bump(item.id, -1)}
                    onMore={() => bump(item.id, 1)}
                  />
                ) : (
                  <span className={css.gone}>Sold out</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <VStack gap={3}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} index={i} height={88} />
            ))}
          </VStack>
        )}
        <VStack className={css.tile}>
          <TextInput
            label="Campus ID"
            description={isDemo ? "Demo IDs: EMP001 staff, STU014 student, VIS001 visitor." : "Printed on your campus card. It decides your meal benefit."}
            value={campusId}
            onChange={setTypedId}
          />
          <VStack aria-live="polite" gap={3}>
            {quote.error ? (
              <Banner status="warning" title={quote.error} endContent={<Button label="Try again" variant="secondary" onClick={quote.retry} />} />
            ) : null}
            {quoted ? <Benefit quote={quoted} /> : null}
            {!quoted && !quote.error ? <Text color="secondary">{benefitHint(count, campusId)}</Text> : null}
          </VStack>
        </VStack>
      </VStack>

      <Dock>
        <DockSummary
          note={quoted ? "You pay at the counter" : "Your tray"}
          figure={quoted ? formatINR(quoted.dinerPayablePaise) : count === 0 ? "Empty" : `${count} ${count === 1 ? "item" : "items"}`}
        />
        <DockAction label="Place order" isLoading={busy} isDisabled={!quoted} onClick={place} />
      </Dock>
    </VStack>
  );
}

function benefitHint(count: number, campusId: string): string {
  if (count === 0) return "Add dishes to see your meal benefit.";
  return campusId.trim() ? "Working out your meal benefit…" : "Type your campus ID to see your meal benefit.";
}

function Benefit({ quote }: { quote: CafeteriaQuote }) {
  const rows = [
    { label: "Food", amount: formatINR(quote.grossPaise) },
    { label: "Your institution pays", amount: formatINR(quote.subsidyPaise) },
    { label: "Left of today's benefit", amount: quote.remainingCapPaise === null ? "No daily limit" : formatINR(quote.remainingCapPaise) },
  ];
  return (
    <VStack gap={3}>
      <Text weight="semibold">
        {quote.member.name}, {quote.member.group}
      </Text>
      <dl className={css.receipt} aria-label="Meal benefit">
        {rows.map((r) => (
          <CampusRow key={r.label} {...r} />
        ))}
      </dl>
    </VStack>
  );
}

function CampusRow({ label, amount }: { label: string; amount: string }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{amount}</dd>
    </>
  );
}

function PickupToken({ order, isDemo }: { order: CafeteriaOrderView; isDemo: boolean }) {
  const isCancelled = order.status === "cancelled";
  const toPay = isCancelled
    ? order.counterPaidAt
      ? `This order was cancelled. Ask the counter for your ${formatINR(order.dinerPayablePaise)} back.`
      : "This order was cancelled. There is nothing to pay."
    : order.dinerPayablePaise === 0
      ? "Nothing to pay. Your institution covers this meal."
      : order.counterPaidAt
        ? `${formatINR(order.dinerPayablePaise)} received at the counter.`
        : `Pay ${formatINR(order.dinerPayablePaise)} at the counter when you collect.`;
  return (
    <VStack as="section" className={`${css.tile} ${css.ink}`} aria-label={`Pickup token ${order.pickupToken}`} aria-live="polite">
      <HStack hAlign="between" gap={3}>
        <Text color="inherit">Pickup token</Text>
        <Text color="inherit" weight="semibold">
          {CAFETERIA_STATUS_LABELS[order.status]}
        </Text>
      </HStack>
      <p className={css.token}>{order.pickupToken}</p>
      <Text color="inherit">{toPay}</Text>
      <Text className={css.soft}>
        {isDemo ? "Nothing is charged in this demo. " : ""}
        {isCancelled ? "You can order again below." : "This page updates while your order is made."}
      </Text>
    </VStack>
  );
}
