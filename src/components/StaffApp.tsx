"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { BellAlertIcon, ReceiptPercentIcon } from "@heroicons/react/24/outline";
import { formatElapsed, formatINR, SERVICE_REQUEST_LABELS, type Order, type OrderStatus } from "@/domain";
import { postJson, shortId, useLive, useNow } from "@/lib/live";
import type { StaffView } from "@/server/store";
import { BillShares } from "./service/BillShares";
import { ConfirmButton } from "./service/ConfirmButton";
import { FloorTiles } from "./service/FloorTiles";
import service from "./service/service.module.css";
import css from "./ui/app.module.css";
import { OrderSlip } from "./ui/OrderSlip";
import { Bento, Panel } from "./ui/Panel";
import { useRun } from "./ui/useRun";

type Run = ReturnType<typeof useRun>["run"];

/** Orders a waiter has to act on come before the ones the kitchen is working on. */
const TURN: Partial<Record<OrderStatus, number>> = { ready: 0, placed: 1 };
const byTurn = (a: Order, b: Order) => (TURN[a.status] ?? 2) - (TURN[b.status] ?? 2) || a.createdAt - b.createdAt;

function Calls({ data, now, busy, run, labelOf }: { data: StaffView; now: number; busy: boolean; run: Run; labelOf: (id: string) => string }) {
  const calls = data.openRequests;
  return (
    <Panel tone={calls.length > 0 ? "blush" : "white"} span={3} title={calls.length > 0 ? `${calls.length} waiting for you` : "Waiting for you"}>
      {calls.length === 0 ? (
        <Text color="inherit">No one is waiting. Calls from tables appear here within seconds.</Text>
      ) : (
        <VStack as="ul" className={css.rows} aria-live="polite">
          {calls.map((r) => (
            <HStack as="li" key={r.id} className={css.row}>
              <HStack gap={3} vAlign="center">
                <Icon icon={r.kind === "bill" ? ReceiptPercentIcon : BellAlertIcon} color="inherit" />
                <VStack gap={0}>
                  <Text color="inherit" type="large" weight="bold">
                    {labelOf(r.tableId)}: {SERVICE_REQUEST_LABELS[r.kind]}
                  </Text>
                  {/* The clock ticks every second; only new calls should be read out. */}
                  <Text type="supporting" color="inherit" hasTabularNumbers aria-live="off">
                    {formatElapsed(r.createdAt, now)} ago
                  </Text>
                </VStack>
              </HStack>
              <Button
                label="Done"
                aria-label={`Done, table ${labelOf(r.tableId)}`}
                variant="primary"
                className={service.touch}
                isDisabled={busy}
                onClick={() => void run(() => postJson(`/api/requests/${r.id}/resolve`))}
              />
            </HStack>
          ))}
        </VStack>
      )}
    </Panel>
  );
}

function Bills({ data, busy, run }: { data: StaffView; busy: boolean; run: Run }) {
  const hasClaim = (t: StaffView["floor"][number]) => t.unpaidShares?.some((s) => s.claimed) ?? false;
  const due = data.floor.filter((t) => t.billDue && t.unpaidShares?.length).sort((a, b) => Number(hasClaim(b)) - Number(hasClaim(a)));
  const total = due.reduce((sum, t) => sum + (t.billDue ?? 0), 0);
  return (
    <Panel
      span={3}
      title="Bills to collect"
      action={
        due.length > 0 ? (
          <Text color="inherit" weight="semibold" hasTabularNumbers>
            {formatINR(total)}
          </Text>
        ) : undefined
      }
    >
      {due.length === 0 ? (
        <Text color="inherit">No open bills. A bill appears here when a guest opens it on their phone, or when you make it under Tables.</Text>
      ) : (
        <VStack gap={5} aria-live="polite">
          {due.map((t) => (
            <VStack key={t.table.id} gap={3}>
              <HStack hAlign="between" vAlign="end" gap={3}>
                <span className={service.label}>{t.table.label}</span>
                <Text color="inherit" hasTabularNumbers>
                  {formatINR(t.billDue ?? 0)} due
                </Text>
              </HStack>
              <BillShares table={t} busy={busy} run={run} />
            </VStack>
          ))}
        </VStack>
      )}
    </Panel>
  );
}

/** What staff can do with an occupied table: make its bill, or free it when nobody will pay. */
function TableActions({ table, busy, run }: { table: StaffView["floor"][number]; busy: boolean; run: Run }) {
  const { sessionId, activeOrders, billDue = 0, canBill } = table;
  const { id, label } = table.table;
  if (!sessionId || activeOrders > 0) return null;
  const isClaimed = table.unpaidShares?.some((s) => s.claimed) ?? false;
  const warning = billDue > 0 ? `${formatINR(billDue)} stays unpaid and is written to the activity log.` : canBill ? "Their order has no bill yet and stays unpaid." : "Nothing is owed.";
  return (
    <HStack gap={2} wrap="wrap">
      {canBill ? (
        <Button
          label="Make bill"
          aria-label={`Make the bill of table ${label}`}
          variant="primary"
          className={`${service.touch} ${service.grow}`}
          isDisabled={busy}
          onClick={() => void run(() => postJson(`/api/staff/tables/${id}/bill`, { sessionId }), `Table ${label}: bill ready under Bills to collect.`)}
        />
      ) : null}
      {isClaimed ? null : (
        <ConfirmButton
          label="Free table"
          aria-label={`Free table ${label}`}
          variant="secondary"
          className={`${service.touch} ${service.grow}`}
          isDisabled={busy}
          isDestructive
          title={`Free table ${label} without payment?`}
          description={`Do this when the guests have left. ${warning}`}
          actionLabel="Free table"
          onConfirm={() => run(() => postJson(`/api/staff/tables/${id}/close`, { sessionId }), `Table ${label} is free.`)}
        />
      )}
    </HStack>
  );
}

function OrderActions({ order, table, canMove, busy, run }: { order: Order; table: string; canMove: boolean; busy: boolean; run: Run }) {
  const name = `Order ${shortId(order.id)}`;
  const move = (to: OrderStatus, ok: string) => run(() => postJson(`/api/orders/${order.id}/status`, { to }), ok);
  if (!canMove) return <Text type="supporting">{order.status === "ready" ? "Ready for a waiter to serve." : "A waiter or the kitchen moves this order on."}</Text>;
  if (order.status === "ready") {
    return (
      <Button label="Mark served" variant="primary" width="100%" className={service.touch} isDisabled={busy} onClick={() => void move("served", `${name} served.`)} />
    );
  }
  if (order.status !== "placed") return <Text type="supporting">In the kitchen. It moves to the front here when it is ready.</Text>;
  return (
    <>
      <Button
        label="Send to kitchen"
        variant="primary"
        className={`${service.touch} ${service.grow}`}
        isDisabled={busy}
        onClick={() => void move("confirmed", `${name} sent to the kitchen.`)}
      />
      <ConfirmButton
        label="Cancel"
        aria-label={`Cancel ${name.toLowerCase()}`}
        variant="ghost"
        className={service.touch}
        isDisabled={busy}
        isDestructive
        title={`Cancel the order of table ${table}?`}
        description="The guest sees it as cancelled and it never reaches the kitchen. They can order again."
        actionLabel="Cancel order"
        onConfirm={() => move("cancelled", `${name} cancelled.`)}
      />
    </>
  );
}

/** Waiter's floor: who is waiting, bills to collect, orders to move on, then every table. Phone first. */
export function StaffApp({ canCollect, canMove }: { canCollect: boolean; canMove: boolean }) {
  const live = useLive<StaffView>("/api/staff");
  const now = useNow(live.clockOffset);
  const { busy, run } = useRun(live.refresh);
  const data = live.data;
  const labelOf = (tableId: string) => data?.floor.find((f) => f.table.id === tableId)?.table.label ?? tableId;

  if (!data) {
    return (
      <VStack gap={4}>
        {live.error ? <Banner status="warning" title={live.error} /> : null}
        <Grid columns={{ minWidth: 260 }} gap={4}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} index={i} height={180} radius="rounded" />
          ))}
        </Grid>
      </VStack>
    );
  }

  const orders = [...data.activeOrders].sort(byTurn);
  const yours = orders.filter((o) => TURN[o.status] !== undefined).length;

  return (
    <VStack gap={6}>
      {live.error ? <Banner status="warning" title={live.error} /> : null}
      <Bento>
        <Calls data={data} now={now} busy={busy} run={run} labelOf={labelOf} />
        {canCollect ? <Bills data={data} busy={busy} run={run} /> : null}
      </Bento>

      <VStack as="section" gap={3} aria-labelledby="orders-h">
        <HStack gap={3} vAlign="center">
          <h2 id="orders-h" className={css.panelTitle}>
            Open orders
          </h2>
          {yours > 0 ? <Badge label={`${yours} for you`} variant="yellow" /> : null}
        </HStack>
        {orders.length === 0 ? (
          <EmptyState isCompact title="No open orders" description="New orders from the table codes appear here. Send them to the kitchen to start cooking." />
        ) : (
          <Grid columns={{ minWidth: 280 }} gap={4}>
            {orders.map((o) => (
              <OrderSlip
                key={o.id}
                title={`${labelOf(o.tableId)}, order ${shortId(o.id)}`}
                status={o.status}
                meta={`Placed ${formatElapsed(o.createdAt, now)} ago`}
                lines={o.items}
                footer={<OrderActions order={o} table={labelOf(o.tableId)} canMove={canMove} busy={busy} run={run} />}
              />
            ))}
          </Grid>
        )}
      </VStack>

      <VStack as="section" gap={3} aria-labelledby="floor-h">
        <h2 id="floor-h" className={css.panelTitle}>
          Tables
        </h2>
        {data.floor.length === 0 ? (
          <EmptyState isCompact title="No tables yet" description="An owner or manager adds them under Tables and codes." />
        ) : (
          <FloorTiles floor={data.floor} now={now} actions={canCollect ? (t) => <TableActions table={t} busy={busy} run={run} /> : undefined} />
        )}
      </VStack>
    </VStack>
  );
}
