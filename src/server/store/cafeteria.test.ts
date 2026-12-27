import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_CAFETERIA } from "../cafeteria-seed";
import {
  cafeteriaOutletView,
  cafeteriaQueue,
  cafeteriaSiteView,
  confirmCafeteriaCounterPayment,
  institutionReport,
  placeCafeteriaOrder,
  quoteCafeteriaOrder,
  resetDemo,
  setCafeteriaOrderStatus,
  StoreError,
} from ".";

const NOW = Date.UTC(2026, 11, 27, 8, 0);

async function expectStatus(fn: () => Promise<unknown>, status: number) {
  const err = await fn().then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(StoreError);
  expect((err as StoreError).status).toBe(status);
}

describe("cafeteria store", () => {
  beforeEach(async () => {
    await resetDemo(NOW);
  }, 30_000);

  it("seeds one demo campus with three counters and entitlement groups", async () => {
    const site = await cafeteriaSiteView(NOW);
    expect(site.site.name).toBe(DEMO_CAFETERIA.name);
    expect(site.outlets).toHaveLength(3);
    expect(site.demoMembers.map((m) => m.code).sort()).toEqual(["EMP001", "STU014", "VIS001"]);
  });

  it("subsidises a staff order, issues a pickup token and records institution spend", async () => {
    const site = await cafeteriaSiteView(NOW);
    const token = site.outlets[0].href.replace("/c/", "");
    const outlet = await cafeteriaOutletView(token, NOW);
    const cart = [{ itemId: outlet.menu[0].id, qty: 1 }];
    const quote = await quoteCafeteriaOrder(token, "emp001", cart, NOW);
    expect(quote.subsidyPaise).toBe(quote.grossPaise);
    expect(quote.dinerPayablePaise).toBe(0);

    const order = await placeCafeteriaOrder(token, "EMP001", cart, NOW);
    expect(order.pickupToken).toBe("C001");
    expect(order.status).toBe("placed");

    const queue = await cafeteriaQueue(outlet.outlet.id, NOW);
    expect(queue.orders).toHaveLength(1);
    await setCafeteriaOrderStatus(order.id, "accepted", NOW);
    await setCafeteriaOrderStatus(order.id, "preparing", NOW);
    await setCafeteriaOrderStatus(order.id, "ready", NOW);
    const collected = await setCafeteriaOrderStatus(order.id, "collected", NOW);
    expect(collected.status).toBe("collected");

    const report = await institutionReport(NOW);
    expect(report.orders).toBe(1);
    expect(report.subsidyPaise).toBe(order.subsidyPaise);
  });

  it("rejects an unknown campus ID and an illegal status jump", async () => {
    const site = await cafeteriaSiteView(NOW);
    const token = site.outlets[0].href.replace("/c/", "");
    const outlet = await cafeteriaOutletView(token, NOW);
    await expectStatus(() => placeCafeteriaOrder(token, "NOPE", [{ itemId: outlet.menu[0].id, qty: 1 }], NOW), 404);
    const order = await placeCafeteriaOrder(token, "VIS001", [{ itemId: outlet.menu[0].id, qty: 1 }], NOW);
    expect(order.subsidyPaise).toBe(0);
    await expectStatus(() => setCafeteriaOrderStatus(order.id, "ready", NOW), 409);
  });

  it("keeps pickup tokens unique across IST days", async () => {
    const site = await cafeteriaSiteView(NOW);
    const token = site.outlets[0].href.replace("/c/", "");
    const outlet = await cafeteriaOutletView(token, NOW);
    const cart = [{ itemId: outlet.menu[0].id, qty: 1 }];

    const first = await placeCafeteriaOrder(token, "VIS001", cart, NOW);
    expect(first.pickupToken).toBe("C001");

    const nextDay = NOW + 86_400_000;
    const second = await placeCafeteriaOrder(token, "VIS001", cart, nextDay);
    expect(second.pickupToken).toBe("C002");
    expect(second.pickupToken).not.toBe(first.pickupToken);
  });

  it("mints distinct tokens for concurrent checkouts", async () => {
    const site = await cafeteriaSiteView(NOW);
    const token = site.outlets[0].href.replace("/c/", "");
    const outlet = await cafeteriaOutletView(token, NOW);
    const cart = [{ itemId: outlet.menu[0].id, qty: 1 }];

    const [a, b] = await Promise.all([
      placeCafeteriaOrder(token, "EMP001", cart, NOW),
      placeCafeteriaOrder(token, "STU014", cart, NOW),
    ]);
    expect(new Set([a.pickupToken, b.pickupToken]).size).toBe(2);
  });

  it("reverses subsidy on cancel so the daily cap and report stay reconcilable", async () => {
    const site = await cafeteriaSiteView(NOW);
    const token = site.outlets[0].href.replace("/c/", "");
    const outlet = await cafeteriaOutletView(token, NOW);
    const cart = [{ itemId: outlet.menu[0].id, qty: 1 }];

    const firstQuote = await quoteCafeteriaOrder(token, "EMP001", cart, NOW);
    expect(firstQuote.subsidyPaise).toBe(firstQuote.grossPaise);

    const order = await placeCafeteriaOrder(token, "EMP001", cart, NOW);
    expect(order.subsidyPaise).toBeGreaterThan(0);

    const afterPlace = await quoteCafeteriaOrder(token, "EMP001", cart, NOW);
    expect(afterPlace.remainingCapPaise).toBe((firstQuote.remainingCapPaise ?? 0) - order.subsidyPaise);

    const cancelled = await setCafeteriaOrderStatus(order.id, "cancelled", NOW);
    expect(cancelled.status).toBe("cancelled");

    const afterCancel = await quoteCafeteriaOrder(token, "EMP001", cart, NOW);
    expect(afterCancel.subsidyPaise).toBe(firstQuote.subsidyPaise);
    expect(afterCancel.remainingCapPaise).toBe(firstQuote.remainingCapPaise);

    const replacement = await placeCafeteriaOrder(token, "EMP001", cart, NOW);
    expect(replacement.subsidyPaise).toBe(order.subsidyPaise);

    const report = await institutionReport(NOW);
    expect(report.orders).toBe(1);
    expect(report.subsidyPaise).toBe(replacement.subsidyPaise);
  });

  it("requires staff-confirmed counter payment before collecting a payable order", async () => {
    const site = await cafeteriaSiteView(NOW);
    const token = site.outlets[0].href.replace("/c/", "");
    const outlet = await cafeteriaOutletView(token, NOW);
    const cart = [{ itemId: outlet.menu[0].id, qty: 1 }];

    const visitor = await placeCafeteriaOrder(token, "VIS001", cart, NOW);
    expect(visitor.dinerPayablePaise).toBeGreaterThan(0);
    expect(visitor.counterPaidAt).toBeNull();

    await setCafeteriaOrderStatus(visitor.id, "accepted", NOW);
    await setCafeteriaOrderStatus(visitor.id, "preparing", NOW);
    await setCafeteriaOrderStatus(visitor.id, "ready", NOW);
    await expectStatus(() => setCafeteriaOrderStatus(visitor.id, "collected", NOW), 409);

    const unpaidReport = await institutionReport(NOW);
    expect(unpaidReport.dinerPaidPaise).toBe(0);

    const paid = await confirmCafeteriaCounterPayment(visitor.id, NOW);
    expect(paid.counterPaidAt).toBe(NOW);
    const collected = await setCafeteriaOrderStatus(visitor.id, "collected", NOW);
    expect(collected.status).toBe("collected");

    const paidReport = await institutionReport(NOW);
    expect(paidReport.dinerPaidPaise).toBe(visitor.dinerPayablePaise);
  });

  it("lets staff confirm payment and collect in one action", async () => {
    const site = await cafeteriaSiteView(NOW);
    const token = site.outlets[0].href.replace("/c/", "");
    const outlet = await cafeteriaOutletView(token, NOW);
    const order = await placeCafeteriaOrder(token, "STU014", [{ itemId: outlet.menu[0].id, qty: 1 }], NOW);
    expect(order.dinerPayablePaise).toBeGreaterThan(0);

    await setCafeteriaOrderStatus(order.id, "accepted", NOW);
    await setCafeteriaOrderStatus(order.id, "preparing", NOW);
    await setCafeteriaOrderStatus(order.id, "ready", NOW);
    const collected = await setCafeteriaOrderStatus(order.id, "collected", NOW, { confirmCounterPayment: true });
    expect(collected.status).toBe("collected");
    expect(collected.counterPaidAt).toBe(NOW);

    const report = await institutionReport(NOW);
    expect(report.dinerPaidPaise).toBe(order.dinerPayablePaise);
  });

  it("lets a fully subsidised order skip counter payment", async () => {
    const site = await cafeteriaSiteView(NOW);
    const token = site.outlets[0].href.replace("/c/", "");
    const outlet = await cafeteriaOutletView(token, NOW);
    const order = await placeCafeteriaOrder(token, "EMP001", [{ itemId: outlet.menu[0].id, qty: 1 }], NOW);
    expect(order.dinerPayablePaise).toBe(0);

    await setCafeteriaOrderStatus(order.id, "accepted", NOW);
    await setCafeteriaOrderStatus(order.id, "preparing", NOW);
    await setCafeteriaOrderStatus(order.id, "ready", NOW);
    const collected = await setCafeteriaOrderStatus(order.id, "collected", NOW);
    expect(collected.status).toBe("collected");
    expect(collected.counterPaidAt).toBeNull();

    const report = await institutionReport(NOW);
    expect(report.dinerPaidPaise).toBe(0);
  });

  it("keeps the daily cap usable after a next-day cancel", async () => {
    const site = await cafeteriaSiteView(NOW);
    const token = site.outlets[0].href.replace("/c/", "");
    const outlet = await cafeteriaOutletView(token, NOW);
    const cart = [{ itemId: outlet.menu[0].id, qty: 1 }];

    const order = await placeCafeteriaOrder(token, "EMP001", cart, NOW);
    expect(order.subsidyPaise).toBeGreaterThan(0);

    const nextDay = NOW + 86_400_000;
    const cancelled = await setCafeteriaOrderStatus(order.id, "cancelled", nextDay);
    expect(cancelled.status).toBe("cancelled");

    const quote = await quoteCafeteriaOrder(token, "EMP001", cart, nextDay);
    expect(quote.subsidyPaise).toBe(quote.grossPaise);
    const replacement = await placeCafeteriaOrder(token, "EMP001", cart, nextDay);
    expect(replacement.subsidyPaise).toBe(replacement.grossPaise);
  });

  it("lists institution report recent orders newest-first", async () => {
    const site = await cafeteriaSiteView(NOW);
    const token = site.outlets[0].href.replace("/c/", "");
    const outlet = await cafeteriaOutletView(token, NOW);
    const cart = [{ itemId: outlet.menu[0].id, qty: 1 }];

    const first = await placeCafeteriaOrder(token, "VIS001", cart, NOW);
    const second = await placeCafeteriaOrder(token, "VIS001", cart, NOW + 1_000);
    const report = await institutionReport(NOW + 1_000);
    expect(report.recent.map((o) => o.id)).toEqual([second.id, first.id]);
  });
});
