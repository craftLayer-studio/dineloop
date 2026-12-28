"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Grid } from "@astryxdesign/core/Grid";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { STATION_LABELS, type Order, type OrderItem, type Station } from "@/domain";
import { postJson, useLive, useNow } from "@/lib/live";
import type { StaffView } from "@/server/store";
import { KitchenTicket } from "./service/KitchenTicket";
import service from "./service/service.module.css";
import { byUrgency, isLate, type Ticket } from "./service/tickets";
import css from "./ui/app.module.css";
import { useRun } from "./ui/useRun";

const STATIONS = Object.keys(STATION_LABELS) as Station[];

/** Kitchen display: confirmed orders split by station, late ones first, with a timer against the prep time. */
export function KitchenApp() {
  const live = useLive<StaffView>("/api/staff");
  const now = useNow(live.clockOffset);
  const { busy, run } = useRun(live.refresh);
  const data = live.data;

  if (!data) {
    return (
      <VStack gap={4}>
        {live.error ? <Banner status="warning" title={live.error} /> : null}
        <Grid columns={{ minWidth: 340 }} gap={5}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} index={i} height={360} radius="rounded" />
          ))}
        </Grid>
      </VStack>
    );
  }

  const orders = data.activeOrders.filter((o) => o.status === "confirmed" || o.status === "cooking");
  const labelOf = (tableId: string) => data.floor.find((f) => f.table.id === tableId)?.table.label ?? tableId;
  const stations = STATIONS.map((station) => ({
    station,
    tickets: orders
      .map((order): Ticket => ({ order, items: order.items.filter((i) => i.station === station) }))
      .filter((t) => t.items.length > 0)
      .sort(byUrgency(now)),
  }));
  const quiet = stations.filter((s) => s.tickets.length === 0);

  const moveOrder = (order: Order, to: "cooking" | "ready") =>
    void run(() => postJson(`/api/orders/${order.id}/status`, { to }), `${labelOf(order.tableId)}: ${to === "ready" ? "ready to serve" : "cooking"}.`);
  const moveItem = (order: Order, item: OrderItem, station: Station, to: "cooking" | "ready") =>
    void run(() => postJson(`/api/orders/${order.id}/items/${item.id}/status`, { to, station }), `${item.name}: ${to}.`);

  return (
    <VStack gap={6}>
      {live.error ? <Banner status="warning" title={live.error} /> : null}
      {orders.length === 0 ? (
        <VStack gap={3} paddingBlock={10}>
          <p className={css.figure}>All clear</p>
          <Text type="large">Orders appear here as soon as a waiter sends them to the kitchen.</Text>
        </VStack>
      ) : (
        <VStack className={service.board}>
          {stations
            .filter((s) => s.tickets.length > 0)
            .map(({ station, tickets }) => {
              const late = tickets.filter((t) => isLate(t, now)).length;
              return (
                <VStack as="section" key={station} gap={4} aria-labelledby={`st-${station}`}>
                  <HStack gap={3} vAlign="center" hAlign="between">
                    <h2 id={`st-${station}`} className={service.stationName}>
                      {STATION_LABELS[station]}
                    </h2>
                    <HStack gap={2}>
                      {late > 0 ? <Badge label={`${late} late`} variant="error" /> : null}
                      <Badge label={`${tickets.length} open`} variant="neutral" />
                    </HStack>
                  </HStack>
                  {tickets.map((ticket) => (
                    <KitchenTicket
                      key={ticket.order.id}
                      ticket={ticket}
                      table={labelOf(ticket.order.tableId)}
                      station={station}
                      now={now}
                      busy={busy}
                      onItem={(item, to) => moveItem(ticket.order, item, station, to)}
                      onOrder={(to) => moveOrder(ticket.order, to)}
                    />
                  ))}
                </VStack>
              );
            })}
        </VStack>
      )}
      {orders.length > 0 && quiet.length > 0 ? <Text type="large">Clear: {quiet.map((s) => STATION_LABELS[s.station]).join(", ")}.</Text> : null}
    </VStack>
  );
}
