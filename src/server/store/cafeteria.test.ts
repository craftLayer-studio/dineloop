import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_CAFETERIA } from "../cafeteria-seed";
import {
  cafeteriaOutletView,
  cafeteriaQueue,
  cafeteriaSiteView,
  campusCounters,
  confirmCafeteriaCounterPayment,
  institutionReport,
  MAX_DAILY_CAP_PAISE,
  placeCafeteriaOrder,
  quoteCafeteriaOrder,
  resetDemo,
  setCafeteriaOrderStatus,
  setCafeteriaOutletActive,
  StoreError,
  updateEntitlementGroup,
  upsertCafeteriaMember,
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

  it("toggles an outlet inactive so diners cannot open that counter", async () => {
    const before = await cafeteriaSiteView(NOW);
    expect(before.outlets).toHaveLength(3);
    const outletId = before.outlets[0].id;
    const token = before.outlets[0].href.replace("/c/", "");

    const paused = await setCafeteriaOutletActive(outletId, false, NOW);
    expect(paused.byOutlet.find((o) => o.outletId === outletId)?.active).toBe(false);

    const site = await cafeteriaSiteView(NOW);
    expect(site.outlets.map((o) => o.id)).not.toContain(outletId);
    await expectStatus(() => cafeteriaOutletView(token, NOW), 409);
    // Staff still see it, so they can finish the orders it already has.
    expect((await campusCounters()).find((o) => o.id === outletId)).toMatchObject({ active: false });

    const restored = await setCafeteriaOutletActive(outletId, true, NOW);
    expect(restored.byOutlet.find((o) => o.outletId === outletId)?.active).toBe(true);
    expect((await cafeteriaSiteView(NOW)).outlets).toHaveLength(3);
  });

  it("adds and updates a campus member, including deactivation", async () => {
    const added = await upsertCafeteriaMember(
      { employeeCode: "emp099", displayName: "  Neha Demo  ", groupId: "student", active: true },
      NOW,
    );
    const neha = added.members.find((m) => m.code === "EMP099");
    expect(neha).toEqual({ code: "EMP099", name: "Neha Demo", group: "Student meals", groupId: "student", active: true });

    const site = await cafeteriaSiteView(NOW);
    const token = site.outlets[0].href.replace("/c/", "");
    const outlet = await cafeteriaOutletView(token, NOW);
    const cart = [{ itemId: outlet.menu[0].id, qty: 1 }];
    const quote = await quoteCafeteriaOrder(token, "EMP099", cart, NOW);
    expect(quote.member.group).toBe("Student meals");
    expect(quote.subsidyPaise).toBe(Math.round(quote.grossPaise / 2));

    const updated = await upsertCafeteriaMember(
      { employeeCode: "EMP099", displayName: "Neha Staff", groupId: "staff", active: true },
      NOW,
    );
    expect(updated.members.find((m) => m.code === "EMP099")?.groupId).toBe("staff");
    const staffQuote = await quoteCafeteriaOrder(token, "EMP099", cart, NOW);
    expect(staffQuote.subsidyPaise).toBe(staffQuote.grossPaise);

    await upsertCafeteriaMember(
      { employeeCode: "EMP099", displayName: "Neha Staff", groupId: "staff", active: false },
      NOW,
    );
    await expectStatus(() => placeCafeteriaOrder(token, "EMP099", cart, NOW), 404);
  });

  it("rejects a member with an unknown group or a bad employee code", async () => {
    await expectStatus(
      () => upsertCafeteriaMember({ employeeCode: "EMP099", displayName: "Neha", groupId: "alumni", active: true }, NOW),
      400,
    );
    await expectStatus(
      () => upsertCafeteriaMember({ employeeCode: "bad code!", displayName: "Neha", groupId: "staff", active: true }, NOW),
      400,
    );
  });

  it("edits a meal group within safe percent, cap and kind bounds", async () => {
    const site = await cafeteriaSiteView(NOW);
    const token = site.outlets[0].href.replace("/c/", "");
    const outlet = await cafeteriaOutletView(token, NOW);
    const cart = [{ itemId: outlet.menu[0].id, qty: 1 }];

    const updated = await updateEntitlementGroup(
      "student",
      { kind: "part", percentCovered: 25, dailyCapPaise: 5000 },
      NOW,
    );
    expect(updated.groups.find((g) => g.id === "student")).toEqual({
      id: "student",
      name: "Student meals",
      kind: "part",
      percentCovered: 25,
      dailyCapPaise: 5000,
    });
    const quote = await quoteCafeteriaOrder(token, "STU014", cart, NOW);
    expect(quote.subsidyPaise).toBe(Math.round(quote.grossPaise * 0.25));

    const full = await updateEntitlementGroup("visitor", { kind: "full", percentCovered: 40, dailyCapPaise: 20000 }, NOW);
    expect(full.groups.find((g) => g.id === "visitor")?.percentCovered).toBe(100);
    const visitor = await quoteCafeteriaOrder(token, "VIS001", cart, NOW);
    expect(visitor.subsidyPaise).toBe(visitor.grossPaise);

    const none = await updateEntitlementGroup("staff", { kind: "none", percentCovered: 80, dailyCapPaise: 9000 }, NOW);
    expect(none.groups.find((g) => g.id === "staff")).toMatchObject({ kind: "none", percentCovered: 0, dailyCapPaise: null });

    await expectStatus(() => updateEntitlementGroup("student", { kind: "part", percentCovered: 101, dailyCapPaise: 5000 }, NOW), 400);
    await expectStatus(
      () => updateEntitlementGroup("student", { kind: "part", percentCovered: 50, dailyCapPaise: MAX_DAILY_CAP_PAISE + 1 }, NOW),
      400,
    );
    await expectStatus(
      () => updateEntitlementGroup("student", { kind: "part", percentCovered: 50.5, dailyCapPaise: 5000 }, NOW),
      400,
    );
    await expectStatus(() => updateEntitlementGroup("missing", { kind: "part", percentCovered: 50, dailyCapPaise: null }, NOW), 404);
    await expectStatus(() => setCafeteriaOutletActive("missing", false, NOW), 404);
  });
});
