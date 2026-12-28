"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { ExclamationTriangleIcon } from "@heroicons/react/24/solid";
import {
  formatElapsed,
  ITEM_KITCHEN_STATUS_LABELS,
  kitchenStatusOf,
  STATION_LABELS,
  type ItemKitchenStatus,
  type OrderItem,
  type Station,
} from "@/domain";
import { shortId } from "@/lib/live";
import css from "./service.module.css";
import { isLate, MINUTE, ticketClock, type Ticket } from "./tickets";

const ITEM_BADGE: Record<ItemKitchenStatus, "neutral" | "orange" | "success"> = { queued: "neutral", cooking: "orange", ready: "success" };

function DishLine({ item, busy, onMove }: { item: OrderItem; busy: boolean; onMove: (to: "cooking" | "ready") => void }) {
  const status = kitchenStatusOf(item);
  const canMove = item.id !== undefined && status !== "ready";
  return (
    <li className={`${css.dishLine} ${status === "ready" ? css.dishDone : ""}`}>
      <div className={css.dishName}>
        <span className={css.dishQty}>{item.qty}×</span>
        <VStack gap={1}>
          <span>
            {item.name}
            {item.variantName !== "Regular" ? `, ${item.variantName.toLowerCase()}` : ""}
          </span>
          {item.note ? <span className={css.dishNote}>Note: {item.note}</span> : null}
        </VStack>
      </div>
      <HStack gap={2} vAlign="center" wrap="wrap">
        <Badge label={ITEM_KITCHEN_STATUS_LABELS[status]} variant={ITEM_BADGE[status]} />
        {canMove && status === "queued" ? (
          <Button label="Start" aria-label={`Start ${item.name}`} variant="secondary" className={css.itemButton} isDisabled={busy} onClick={() => onMove("cooking")} />
        ) : null}
        {canMove ? (
          <Button label="Ready" aria-label={`${item.name} ready`} variant="secondary" className={css.itemButton} isDisabled={busy} onClick={() => onMove("ready")} />
        ) : null}
      </HStack>
    </li>
  );
}

/** One order on one station, sized to be read from two metres. */
export function KitchenTicket({
  ticket,
  table,
  station,
  now,
  busy,
  onItem,
  onOrder,
}: {
  ticket: Ticket;
  table: string;
  station: Station;
  now: number;
  busy: boolean;
  onItem: (item: OrderItem, to: "cooking" | "ready") => void;
  onOrder: (to: "cooking" | "ready") => void;
}) {
  const { order, items } = ticket;
  const { since, target } = ticketClock(ticket);
  const elapsed = now - since;
  const late = isLate(ticket, now);
  const minutesOver = Math.max(1, Math.floor((elapsed - target) / MINUTE));
  const elsewhere = [...new Set(order.items.map((i) => i.station))].filter((s) => s !== station).map((s) => STATION_LABELS[s]);
  const starting = order.status === "confirmed";
  return (
    <article className={`${css.ticket} ${late ? css.late : ""}`} aria-label={`Table ${table}, order ${shortId(order.id)}${late ? ", late" : ""}`}>
      {late ? (
        <div className={css.lateBar}>
          <ExclamationTriangleIcon aria-hidden="true" />
          Late by {minutesOver} min
        </div>
      ) : null}
      <div className={css.ticketBody}>
        <div className={css.ticketHead}>
          <VStack gap={1}>
            <span className={css.ticketTable}>{table}</span>
            <Text type="large" color="inherit">
              Order {shortId(order.id)}
            </Text>
          </VStack>
          <VStack gap={1}>
            <span className={css.ticketTime}>{formatElapsed(since, now)}</span>
            <Text type="large" color="inherit" justify="end">
              of {Math.round(target / MINUTE)} min
            </Text>
          </VStack>
        </div>
        <div className={css.timeTrack} aria-hidden="true">
          <div className={css.timeFill} style={{ inlineSize: `${Math.min(100, Math.max(0, (elapsed / target) * 100))}%` }} />
        </div>
        <ul className={css.dishes}>
          {items.map((item, i) => (
            <DishLine key={item.id ?? i} item={item} busy={busy} onMove={(to) => onItem(item, to)} />
          ))}
        </ul>
        {elsewhere.length > 0 ? (
          <Text type="large" color="inherit">
            Also on {elsewhere.join(", ")}. The button below moves the whole order.
          </Text>
        ) : null}
        <Button
          label={starting ? "Start cooking" : "Bump: ready"}
          variant={starting ? "secondary" : "primary"}
          className={css.bump}
          width="100%"
          isDisabled={busy}
          onClick={() => onOrder(starting ? "cooking" : "ready")}
        />
      </div>
    </article>
  );
}
