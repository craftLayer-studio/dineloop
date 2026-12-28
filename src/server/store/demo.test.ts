/** The shared demo: a reset keeps printed codes working, and an idle demo starts over by itself. */
import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_RESTAURANT } from "../seed";
import * as store from ".";

const NOW = Date.UTC(2026, 10, 19, 8, 0);
const HOUR = 3_600_000;
const RID = DEMO_RESTAURANT.id;
const cart = [{ itemId: "masala-chai", variantId: "regular", qty: 1 }];
const codes = async () => (await store.listTablesWithTokens(RID)).map((t) => t.qrToken);
const orders = async (now: number) => (await store.staffView(RID, now)).activeOrders.map((o) => o.id);

describe("shared demo", () => {
  beforeEach(() => store.resetDemo(NOW));

  it("keeps every table code when it is reset", async () => {
    const before = await codes();
    await store.resetDemo(NOW + HOUR);
    expect(await codes()).toEqual(before);
    expect(new Set(before).size).toBe(before.length);
  });

  it("starts over only after three quiet hours", async () => {
    const { id: sessionId } = await store.joinTable("t6", NOW);
    const mine = await store.placeOrder("t6", sessionId, cart, NOW);
    await store.refreshIdleDemo(NOW + 2 * HOUR);
    expect(await orders(NOW + 2 * HOUR)).toContain(mine.id);
    await store.refreshIdleDemo(NOW + 4 * HOUR);
    expect(await orders(NOW + 4 * HOUR)).not.toContain(mine.id);
    expect((await orders(NOW + 4 * HOUR)).length).toBeGreaterThan(0);
  });

  it("counts a seated guest and a campus order as activity", async () => {
    const later = NOW + 4 * HOUR;
    const { id: sessionId } = await store.joinTable("t6", later);
    await store.refreshIdleDemo(later);
    expect((await store.listSessions(RID)).map((v) => v.id)).toContain(sessionId);

    await store.resetDemo(NOW);
    const [counter] = (await store.cafeteriaSiteView(NOW)).outlets;
    const token = counter.href.replace("/c/", "");
    const { menu, outlet } = await store.cafeteriaOutletView(token, NOW);
    const mine = await store.placeCafeteriaOrder(token, "VIS001", [{ itemId: menu[0].id, qty: 1 }], later);
    await store.refreshIdleDemo(later);
    expect((await store.cafeteriaQueue(outlet.id, later)).orders.map((o) => o.id)).toContain(mine.id);
  });

  it("lets two visitors arrive at an idle demo at once", async () => {
    await Promise.all([1, 2, 3].map(() => store.refreshIdleDemo(NOW + 5 * HOUR)));
    expect(await codes()).toHaveLength(6);
  });

  it("saves no more numbers for a visit than the table has seats", async () => {
    const { id: sessionId } = await store.joinTable("t1", NOW);
    const save = (phone: string) => store.captureCustomer("t1", sessionId, { phone, consentService: false, consentMarketing: false }, NOW);
    await save("9811100001");
    await save("9811100002");
    await save("9811100002");
    await expect(save("9811100003")).rejects.toThrow(/already saved/);
  });
});
