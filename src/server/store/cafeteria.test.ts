import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_CAFETERIA } from "../cafeteria-seed";
import {
  cafeteriaOutletView,
  cafeteriaQueue,
  cafeteriaSiteView,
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
  });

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
});
