import { describe, expect, it } from "vitest";
import type { Order, OrderItem } from "@/domain";
import { byUrgency, isLate, MINUTE, ticketClock, type Ticket } from "./tickets";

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
