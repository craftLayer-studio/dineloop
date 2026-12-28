import { describe, expect, it } from "vitest";
import type { OrderItem } from "./cart";
import type { Order } from "./order";
import { byUrgency, isLate, MINUTE, orderBoard, ticketClock, type Ticket } from "./tickets";

const NOW = Date.UTC(2026, 11, 28, 14, 0);

function ticket(id: string, sentMinutesAgo: number, prepMinutes: number[]): Ticket {
  const at = NOW - sentMinutesAgo * MINUTE;
  const items = prepMinutes.map((prep, i) => ({ id: `${id}-${i}`, prepMinutes: prep })) as unknown as OrderItem[];
  const order = { id, createdAt: at - 5 * MINUTE, status: "confirmed", events: [{ status: "confirmed", at }], items } as unknown as Order;
  return { order, items };
}

describe("kitchen tickets", () => {
  it("counts from the moment the waiter sent the order, against its slowest dish", () => {
    expect(ticketClock(ticket("a", 6, [8, 15]))).toEqual({ since: NOW - 6 * MINUTE, target: 15 * MINUTE });
  });

  it("is late only after the target has passed", () => {
    expect(isLate(ticket("a", 15, [15]), NOW)).toBe(false);
    expect(isLate(ticket("a", 16, [15]), NOW)).toBe(true);
  });

  it("puts late tickets first, then the oldest", () => {
    const order = [ticket("fresh", 1, [15]), ticket("older", 9, [15]), ticket("late", 8, [5])].sort(byUrgency(NOW)).map((t) => t.order.id);
    expect(order).toEqual(["late", "older", "fresh"]);
  });
});

describe("order board", () => {
  const order = (status: Order["status"], sentMinutesAgo: number) => ({ ...ticket(status, sentMinutesAgo, [10]).order, status });

  it("counts open orders by where they are, and late ones only while the kitchen has them", () => {
    const orders = [order("placed", 40), order("confirmed", 2), order("cooking", 11), order("ready", 30)];
    expect(orderBoard(orders, NOW)).toEqual({ open: 4, waiting: 1, cooking: 2, ready: 1, late: 1 });
  });

  it("calls an order late as soon as one station is, like the kitchen screen", () => {
    const base = order("cooking", 9);
    const items = [
      { ...base.items[0], station: "tandoor", prepMinutes: 5 },
      { ...base.items[0], station: "curry", prepMinutes: 16 },
    ] as unknown as OrderItem[];
    expect(orderBoard([{ ...base, items }], NOW).late).toBe(1);
  });

  it("leaves out served and cancelled orders", () => {
    expect(orderBoard([order("served", 20), order("cancelled", 20)], NOW)).toEqual({ open: 0, waiting: 0, cooking: 0, ready: 0, late: 0 });
  });
});
