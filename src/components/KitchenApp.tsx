"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { enteredAt, formatElapsed, STATION_LABELS, type Order, type OrderStatus, type Station } from "@/domain";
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

  const data = live.data;
  const kitchenOrders = data?.activeOrders.filter((o) => o.status === "confirmed" || o.status === "cooking") ?? [];
  const labelOf = (tableId: string) => data?.floor.find((f) => f.table.id === tableId)?.table.label ?? tableId;
  const stations = STATIONS.map((station) => ({
    station,
    tickets: kitchenOrders
      .map((o) => ({ order: o, items: o.items.filter((i) => i.station === station) }))
      .filter((t) => t.items.length > 0),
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
              return (
                <OrderSlip
                  key={order.id}
                  size="lg"
                  title={`${labelOf(order.tableId)} · #${shortId(order.id)}`}
                  status={order.status}
                  tone={late ? <Badge label="Late" variant="error" /> : undefined}
                  meta={`${formatElapsed(since, now)} since sent · target ${Math.round(target / 60_000)} min`}
                  lines={items}
                  footer={
                    order.status === "confirmed" ? (
                      <Button label="Start cooking" variant="secondary" size="lg" isDisabled={busy} onClick={() => move(order, "cooking", `${labelOf(order.tableId)}: cooking.`)} />
                    ) : (
                      <Button label="Bump: ready" variant="primary" size="lg" isDisabled={busy} onClick={() => move(order, "ready", `${labelOf(order.tableId)}: ready to serve.`)} />
                    )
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
        Status is per order, so bumping at one station marks the whole order ready. Per-station item status is planned.
      </Text>
    </VStack>
  );
}
