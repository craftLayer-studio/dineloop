import type { OrderItem } from "./cart";
import { enteredAt, type Order } from "./order";

export const MINUTE = 60_000;

export interface Ticket {
  order: Order;
  /** The dishes of this order that belong to one station. */
  items: OrderItem[];
}

/** When the ticket reached the kitchen, and how long its slowest dish should take. */
export function ticketClock({ order, items }: Ticket) {
  return {
    since: enteredAt(order, "confirmed") ?? order.createdAt,
    target: Math.max(...items.map((i) => i.prepMinutes)) * MINUTE,
  };
}

export function isLate(ticket: Ticket, now: number): boolean {
  const { since, target } = ticketClock(ticket);
  return now - since > target;
}

/** Late tickets first, then the oldest. */
export function byUrgency(now: number) {
  return (a: Ticket, b: Ticket) => Number(isLate(b, now)) - Number(isLate(a, now)) || ticketClock(a).since - ticketClock(b).since;
}

export interface OrderBoard {
  open: number;
  /** Placed by a guest, not confirmed by staff yet. */
  waiting: number;
  /** With the kitchen, started or not. */
  cooking: number;
  ready: number;
  /** Part of `cooking`: past the prep time of the slowest dish. */
  late: number;
}

/** Where the open orders are. An order counts as late only while the kitchen has it. */
export function orderBoard(orders: Order[], now: number): OrderBoard {
  const waiting = orders.filter((o) => o.status === "placed").length;
  const inKitchen = orders.filter((o) => o.status === "confirmed" || o.status === "cooking");
  const ready = orders.filter((o) => o.status === "ready").length;
  return {
    open: waiting + inKitchen.length + ready,
    waiting,
    cooking: inKitchen.length,
    ready,
    late: inKitchen.filter((order) => isLate({ order, items: order.items }, now)).length,
  };
}
