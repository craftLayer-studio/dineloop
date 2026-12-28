"use client";

import { Button } from "@astryxdesign/core/Button";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { estimatedReadyAt, formatElapsed, minutesRemaining, ORDER_STATUS_LABELS, type Order, type OrderStatus } from "@/domain";
import { shortId, useNow } from "@/lib/live";
import { OrderSlip } from "../ui/OrderSlip";
import css from "./guest.module.css";

const STEPS: OrderStatus[] = ["placed", "confirmed", "cooking", "ready", "served"];

/** What is happening with an order, in the guest's words. */
function progress(order: Order, now: number): { headline: string; text: string } {
  const readyAt = estimatedReadyAt(order);
  if (order.status === "placed") return { headline: "Sent", text: "Waiting for a waiter to confirm" };
  if (readyAt !== undefined) {
    const minutes = minutesRemaining(readyAt, now);
    return minutes > 0 ? { headline: `${minutes} min`, text: "Ready in about" } : { headline: "Almost ready", text: "In the kitchen" };
  }
  if (order.status === "ready") return { headline: "Ready", text: "Coming to your table" };
  if (order.status === "served") return { headline: "Served", text: "Enjoy your meal" };
  if (order.status === "cancelled") return { headline: "Cancelled", text: "This order was cancelled. Ask your waiter if you did not expect that." };
  return { headline: "In the kitchen", text: "Your order is confirmed" };
}

function Progress({ order, now }: { order: Order; now: number }) {
  const { headline, text } = progress(order, now);
  const step = STEPS.indexOf(order.status) + 1;
  const isDone = order.status === "served" || order.status === "cancelled";
  return (
    <VStack className={`${css.tile} ${isDone ? "" : css.ink}`}>
      <VStack gap={2}>
        <Text color="inherit">{text}</Text>
        <p className={isDone ? css.tileTitle : css.figure}>{headline}</p>
      </VStack>
      {order.status === "cancelled" ? null : (
        <div
          className={css.steps}
          role="progressbar"
          aria-label={`Order #${shortId(order.id)}`}
          aria-valuemin={0}
          aria-valuemax={STEPS.length}
          aria-valuenow={step}
          aria-valuetext={ORDER_STATUS_LABELS[order.status]}
        >
          {STEPS.map((s, i) => (
            <span key={s} className={`${css.step} ${i < step ? css.stepOn : ""}`} />
          ))}
        </div>
      )}
    </VStack>
  );
}

export function OrdersSection({ orders, clockOffset, onMenu }: { orders: Order[]; clockOffset: number; onMenu: () => void }) {
  const now = useNow(clockOffset);
  if (orders.length === 0) {
    return (
      <VStack className={css.tile}>
        <h2 className={css.sheetTitle}>No orders yet</h2>
        <Text>Add dishes from the menu and place your order. You can follow it here while it cooks.</Text>
        <Button label="Browse the menu" variant="primary" size="lg" onClick={onMenu} />
      </VStack>
    );
  }
  return (
    <VStack as="section" aria-label="Your orders" gap={8}>
      {[...orders].reverse().map((order) => (
        <VStack key={order.id} gap={3}>
          <Progress order={order} now={now} />
          <OrderSlip
            title={`Order #${shortId(order.id)}`}
            status={order.status}
            meta={`Ordered ${formatElapsed(order.createdAt, now)} ago`}
            lines={order.items}
          />
        </VStack>
      ))}
    </VStack>
  );
}
