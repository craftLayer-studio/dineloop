"use client";

import { useState } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { CAFETERIA_STATUS_LABELS, formatINR, type CafeteriaOrderStatus } from "@/domain";
import { postJson, useLive } from "@/lib/live";
import type { CafeteriaQueueView } from "@/server/store";
import { ConfirmButton } from "./service/ConfirmButton";
import service from "./service/service.module.css";
import { useRun } from "./ui/useRun";

type QueueOrder = CafeteriaQueueView["orders"][number];
type Counters = { now: number; outlets: { id: string; name: string; active: boolean }[] };
type Run = ReturnType<typeof useRun>["run"];

const NEXT: Partial<Record<CafeteriaOrderStatus, CafeteriaOrderStatus>> = {
  placed: "accepted",
  accepted: "preparing",
  preparing: "ready",
  ready: "collected",
};

const STATUS_BADGE: Record<CafeteriaOrderStatus, "yellow" | "info" | "orange" | "success" | "neutral" | "error"> = {
  placed: "yellow",
  accepted: "info",
  preparing: "orange",
  ready: "success",
  collected: "neutral",
  cancelled: "error",
};

function payment(order: QueueOrder): string {
  if (order.dinerPayablePaise === 0) return "Fully covered by the institution";
  const amount = formatINR(order.dinerPayablePaise);
  return order.counterPaidAt ? `${amount} received at the counter` : `Collect ${amount} at the counter`;
}

function Token({ order, canCollect, busy, run }: { order: QueueOrder; canCollect: boolean; busy: boolean; run: Run }) {
  const next = NEXT[order.status];
  const owes = order.dinerPayablePaise > 0 && !order.counterPaidAt;
  const amount = formatINR(order.dinerPayablePaise);
  const move = (body: { to: CafeteriaOrderStatus; confirmPayment?: boolean }, ok: string) =>
    run(() => postJson(`/api/cafeteria/orders/${order.id}/status`, body), ok);
  return (
    <VStack as="li" className={service.token}>
      <HStack gap={3} hAlign="between" vAlign="start">
        <span className={service.tokenNumber}>{order.pickupToken}</span>
        <Badge label={CAFETERIA_STATUS_LABELS[order.status]} variant={STATUS_BADGE[order.status]} />
      </HStack>
      <Text color="inherit">
        {order.memberName}, {order.memberCode}, {order.groupName}
      </Text>
      <hr className={service.tear} />
      <VStack as="ul" gap={1}>
        {order.lines.map((line, i) => (
          <li key={i}>
            <Text color="inherit" type="large" weight="semibold" hasTabularNumbers>
              {line.qty}× {line.name}
            </Text>
          </li>
        ))}
      </VStack>
      <Text color="inherit" weight={owes ? "semibold" : "normal"}>
        {payment(order)}
      </Text>
      <VStack gap={2}>
        {next === "collected" && owes ? (
          canCollect ? (
            <ConfirmButton
              label={`${amount} received, hand over`}
              variant="primary"
              width="100%"
              className={service.touch}
              isDisabled={busy}
              title={`Got ${amount} from ${order.memberName}?`}
              description={`Token ${order.pickupToken}. Confirm only when you have the money. It cannot be undone here.`}
              actionLabel={`Yes, ${amount} received`}
              onConfirm={() => move({ to: "collected", confirmPayment: true }, "Payment recorded and handed over.")}
            />
          ) : (
            <Text color="inherit">Send the diner to the cashier first. Your role cannot take payments.</Text>
          )
        ) : next ? (
          <Button
            label={`Mark ${CAFETERIA_STATUS_LABELS[next].toLowerCase()}`}
            variant="primary"
            width="100%"
            className={service.touch}
            isDisabled={busy}
            onClick={() => void move({ to: next }, `${order.pickupToken}: ${CAFETERIA_STATUS_LABELS[next].toLowerCase()}.`)}
          />
        ) : null}
        <HStack gap={2} wrap="wrap">
          {owes && canCollect && next !== "collected" ? (
            <ConfirmButton
              label={`${amount} received`}
              variant="secondary"
              className={`${service.touch} ${service.grow}`}
              isDisabled={busy}
              title={`Got ${amount} from ${order.memberName}?`}
              description={`Token ${order.pickupToken}. Confirm only when you have the money. It cannot be undone here.`}
              actionLabel={`Yes, ${amount} received`}
              onConfirm={() => run(() => postJson(`/api/cafeteria/orders/${order.id}/pay`, {}), "Counter payment recorded.")}
            />
          ) : null}
          {order.status !== "ready" ? (
            <ConfirmButton
              label="Cancel"
              aria-label={`Cancel token ${order.pickupToken}`}
              variant="ghost"
              className={service.touch}
              isDisabled={busy}
              isDestructive
              title={`Cancel token ${order.pickupToken}?`}
              description={`The diner sees the order as cancelled and can order again.${order.counterPaidAt ? ` Give back the ${amount} they already paid.` : ""}`}
              actionLabel="Cancel order"
              onConfirm={() => move({ to: "cancelled" }, `${order.pickupToken} cancelled.`)}
            />
          ) : null}
        </HStack>
      </VStack>
    </VStack>
  );
}

/** Pickup tokens of one campus counter, with the next step for each. */
export function CafeteriaQueueApp({ canCollect }: { canCollect: boolean }) {
  const site = useLive<Counters>("/api/cafeteria/queue");
  const [outletId, setOutletId] = useState<string>();
  const selected = outletId ?? site.data?.outlets[0]?.id;
  const queue = useLive<CafeteriaQueueView>(selected ? `/api/cafeteria/queue/${selected}` : null);
  const { busy, run } = useRun(queue.refresh);
  const error = site.error ?? queue.error;
  // While another counter loads, the previous one's tokens must not be mistaken for its queue.
  const orders = queue.data?.outlet.id === selected ? queue.data?.orders : undefined;

  return (
    <VStack gap={5}>
      {error ? <Banner status="warning" title={error} /> : null}
      <HStack gap={2} wrap="wrap" role="group" aria-label="Counter">
        {(site.data?.outlets ?? []).map((outlet) => (
          <Button
            key={outlet.id}
            label={outlet.active ? outlet.name : `${outlet.name} (paused)`}
            variant={outlet.id === selected ? "primary" : "secondary"}
            aria-pressed={outlet.id === selected}
            className={service.touch}
            onClick={() => setOutletId(outlet.id)}
          />
        ))}
      </HStack>
      {!orders ? (
        <Skeleton height={240} radius="rounded" />
      ) : orders.length === 0 ? (
        <EmptyState isCompact title="No open tokens" description="New counter orders appear here with a pickup token." />
      ) : (
        <VStack as="ul" className={service.tokens} aria-live="polite">
          {orders.map((order) => (
            <Token key={order.id} order={order} canCollect={canCollect} busy={busy} run={run} />
          ))}
        </VStack>
      )}
    </VStack>
  );
}
