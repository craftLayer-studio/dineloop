import { enteredAt, type Order, type OrderItem } from "@/domain";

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
