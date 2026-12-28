"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import {
  enteredAt,
  formatElapsed,
  ITEM_KITCHEN_STATUS_LABELS,
  kitchenStatusOf,
  STATION_LABELS,
  type Order,
  type OrderItem,
  type OrderStatus,
  type Station,
} from "@/domain";
import { postJson, shortId, useLive, useNow } from "@/lib/live";
import type { StaffView } from "@/server/store";
import { OrderSlip } from "./ui/OrderSlip";
import { useRun } from "./ui/useRun";

const STATIONS = Object.keys(STATION_LABELS) as Station[];

/** Kitchen display: confirmed orders split by station, oldest first, with a timer against the prep time. */
export function KitchenApp() {
  const live = useLive<StaffView>("/api/staff");
  const now = useNow(live.clockOffset);
  const { busy, run } = useRun(live.refresh);
  const move = (order: Order, to: OrderStatus, ok: string) => run(() => postJson(`/api/orders/${order.id}/status`, { to }), ok);
  const moveItem = (order: Order, item: OrderItem, station: Station, to: "cooking" | "ready", ok: string) =>
    run(() => postJson(`/api/orders/${order.id}/items/${item.id}/status`, { to, station }), ok);

  const data = live.data;
  const kitchenOrders = data?.activeOrders.filter((o) => o.status === "confirmed" || o.status === "cooking") ?? [];
  const labelOf = (tableId: string) => data?.floor.find((f) => f.table.id === tableId)?.table.label ?? tableId;
  const stations = STATIONS.map((station) => ({
    station,
    tickets: kitchenOrders
      .map((o) => ({ order: o, items: o.items.filter((i) => i.station === station) }))
      .filter((t) => t.items.length > 0)
      .sort((a, b) => {
        const sinceA = enteredAt(a.order, "confirmed") ?? a.order.createdAt;
        const sinceB = enteredAt(b.order, "confirmed") ?? b.order.createdAt;
        const lateA = now - sinceA > Math.max(...a.items.map((i) => i.prepMinutes)) * 60_000;
        const lateB = now - sinceB > Math.max(...b.items.map((i) => i.prepMinutes)) * 60_000;
        if (lateA !== lateB) return lateA ? -1 : 1;
        return sinceA - sinceB;
      }),
  }));
  const busyStations = stations.filter((s) => s.tickets.length > 0);
  const quiet = stations.filter((s) => s.tickets.length === 0);

  return (
    <VStack gap={5}>
      {live.error ? <Banner status="warning" title={live.error} /> : null}
      {!data ? (
        <Grid columns={{ minWidth: 300 }} gap={4}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} index={i} height={220} />
          ))}
        </Grid>
      ) : null}
      {data && kitchenOrders.length === 0 ? (
        <VStack gap={1} paddingBlock={6}>
          <Heading level={2}>All clear</Heading>
          <Text color="secondary">Orders appear here as soon as a waiter sends them to the kitchen.</Text>
        </VStack>
      ) : null}
      <Grid columns={{ minWidth: 320 }} gap={5}>
        {busyStations.map(({ station, tickets }) => (
          <VStack as="section" key={station} gap={3} aria-labelledby={`st-${station}`}>
            <HStack gap={2} vAlign="center">
              <Heading level={2} id={`st-${station}`}>
                {STATION_LABELS[station]}
              </Heading>
              <Badge label={String(tickets.length)} variant="neutral" />
            </HStack>
            {tickets.map(({ order, items }) => {
              const since = enteredAt(order, "confirmed") ?? order.createdAt;
              const target = Math.max(...items.map((i) => i.prepMinutes)) * 60_000;
              const late = now - since > target;
              const stationReady = items.every((i) => kitchenStatusOf(i) === "ready");
              return (
                <OrderSlip
                  key={order.id}
                  size="lg"
                  title={`${labelOf(order.tableId)}, order ${shortId(order.id)}`}
                  status={order.status}
                  tone={late ? <Badge label="Late" variant="error" /> : stationReady ? <Badge label="Station ready" variant="success" /> : undefined}
                  meta={`${formatElapsed(since, now)} since sent. Target ${Math.round(target / 60_000)} min.`}
                  lines={items}
                  footer={
                    <VStack gap={2}>
                      {items.map((item, i) => {
                        const itemStatus = kitchenStatusOf(item);
                        const canAct = item.id !== undefined && itemStatus !== "ready";
                        return (
                          <HStack key={item.id ?? i} gap={2} vAlign="center" wrap="wrap">
                            <Text size="sm">
                              {item.qty}× {item.name}: {ITEM_KITCHEN_STATUS_LABELS[itemStatus]}
                            </Text>
                            {canAct && itemStatus === "queued" ? (
                              <Button
                                label="Start item"
                                variant="secondary"
                                size="sm"
                                isDisabled={busy}
                                onClick={() => moveItem(order, item, station, "cooking", `${item.name}: cooking.`)}
                              />
                            ) : null}
                            {canAct ? (
                              <Button
                                label="Item ready"
                                variant="primary"
                                size="sm"
                                isDisabled={busy}
                                onClick={() => moveItem(order, item, station, "ready", `${item.name}: ready.`)}
                              />
                            ) : null}
                          </HStack>
                        );
                      })}
                      <HStack gap={2} wrap="wrap">
                        {order.status === "confirmed" ? (
                          <Button label="Start cooking" variant="secondary" size="lg" isDisabled={busy} onClick={() => move(order, "cooking", `${labelOf(order.tableId)}: cooking.`)} />
                        ) : (
                          <Button label="Bump: ready" variant="primary" size="lg" isDisabled={busy} onClick={() => move(order, "ready", `${labelOf(order.tableId)}: ready to serve.`)} />
                        )}
                      </HStack>
                    </VStack>
                  }
                />
              );
            })}
          </VStack>
        ))}
      </Grid>
      {data && quiet.length > 0 && kitchenOrders.length > 0 ? (
        <Text type="supporting">Clear: {quiet.map((s) => STATION_LABELS[s.station]).join(", ")}.</Text>
      ) : null}
      <Text type="supporting">
        Mark each item cooking or ready. The ticket is ready when every item on it is ready.
      </Text>
    </VStack>
  );
}
