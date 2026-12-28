/** A real outlet: a guest's tap never settles a bill, staff do. The demo keeps its simulated payment. */
import { beforeEach, describe, expect, it } from "vitest";
import { rootDb, schema as s } from "../db/client";
import { eq } from "drizzle-orm";
import * as store from ".";

const NOW = Date.UTC(2026, 10, 19, 8, 0);
let n = 0;

async function status(p: Promise<unknown>): Promise<number | undefined> {
  return p.then(
    () => undefined,
    (e: unknown) => (e instanceof store.StoreError ? e.status : -1),
  );
}

/** One table with one ₹200 thali ordered, moved to `upTo`. */
async function orderedVisit(upTo: "placed" | "served" = "served") {
  const owner = { id: `pay-${++n}`, email: `pay${n}@example.com`, name: "Owner" };
  const { restaurantId: rid } = await store.createOrganization(owner, { businessName: "Pay Cafe", category: "cafe", outletName: "Pay Cafe", city: "Pune" }, NOW);
  await store.importMenu(rid, "Mains, Thali, 200, veg");
  await store.addTable(rid, { label: "T1", seats: 4 });
  const [table] = await store.listTablesWithTokens(rid);
  const { id: sessionId } = await store.joinTable(table.id, NOW);
  const [item] = (await store.ownerMenu(rid)).items;
  const order = await store.placeOrder(table.id, sessionId, [{ itemId: item.id, variantId: item.variants[0].id, qty: 1 }], NOW);
  if (upTo === "served") for (const to of ["confirmed", "cooking", "ready", "served"] as const) await store.setOrderStatus(rid, order.id, to, NOW);
  return { rid, tableId: table.id, sessionId, orderId: order.id };
}

async function billedVisit(splitCount = 1) {
  const visit = await orderedVisit();
  await store.prepareBill(visit.tableId, visit.sessionId, { tipPercent: 0, splitCount });
  return visit;
}

const payments = async (rid: string) => (await rootDb()).select().from(s.payments).where(eq(s.payments.restaurantId, rid));

describe("payments at a real outlet", () => {
  let v: Awaited<ReturnType<typeof billedVisit>>;

  beforeEach(async () => {
    v = await billedVisit();
  });

  it("records a guest's tap as a claim, not as a payment", async () => {
    const bill = await store.payShare(v.tableId, v.sessionId, { partIndex: 0, method: "upi" }, NOW);
    expect(bill.parts[0].payment).toBeUndefined();
    expect(bill.parts[0].claimed).toMatchObject({ method: "upi" });
    expect(await payments(v.rid)).toMatchObject([{ status: "pending", gateway: "manual", confirmedBy: null }]);
    const floor = (await store.staffView(v.rid, NOW)).floor[0];
    expect(floor.sessionId).toBe(v.sessionId);
    expect(floor.unpaidShares).toMatchObject([{ index: 0, claimed: "upi" }]);
    expect((await store.ownerView(v.rid, NOW)).summary.collected).toBe(0);
  });

  it("refuses a second claim and a changed bill while staff check", async () => {
    await store.payShare(v.tableId, v.sessionId, { partIndex: 0, method: "upi" }, NOW);
    expect(await status(store.payShare(v.tableId, v.sessionId, { partIndex: 0, method: "upi" }, NOW))).toBe(409);
    expect(await status(store.prepareBill(v.tableId, v.sessionId, { tipPercent: 10, splitCount: 2 }))).toBe(409);
  });

  it("closes the visit when staff confirm, and stores who did", async () => {
    await store.payShare(v.tableId, v.sessionId, { partIndex: 0, method: "upi" }, NOW);
    const bill = await store.collectPayment(v.rid, v.tableId, v.sessionId, 0, "upi", NOW, "staff-9");
    expect(bill.parts[0].payment).toMatchObject({ method: "upi" });
    expect(bill.parts[0].claimed).toBeUndefined();
    expect(await payments(v.rid)).toMatchObject([{ status: "succeeded", gateway: "manual", confirmedBy: "staff-9" }]);
    expect((await store.staffView(v.rid, NOW)).floor[0].state).toBe("free");
    expect(await status(store.collectPayment(v.rid, v.tableId, v.sessionId, 0, "upi", NOW, "staff-9"))).toBe(409);
  });

  it("opens the share again when staff find no money", async () => {
    await store.payShare(v.tableId, v.sessionId, { partIndex: 0, method: "upi" }, NOW);
    const bill = await store.rejectPayment(v.rid, v.tableId, v.sessionId, 0, "staff-9");
    expect(bill.parts[0]).toMatchObject({ index: 0, amount: bill.summary.total });
    expect(bill.parts[0].payment ?? bill.parts[0].claimed).toBeUndefined();
    expect(await status(store.rejectPayment(v.rid, v.tableId, v.sessionId, 0, "staff-9"))).toBe(409);
    const again = await store.payShare(v.tableId, v.sessionId, { partIndex: 0, method: "cash" }, NOW);
    expect(again.parts[0].claimed).toMatchObject({ method: "cash" });
    expect((await payments(v.rid)).map((p) => p.status).sort()).toEqual(["failed", "pending"]);
  });

  it("lets two staff taps settle a share only once", async () => {
    await store.payShare(v.tableId, v.sessionId, { partIndex: 0, method: "upi" }, NOW);
    const results = await Promise.all([1, 2].map((i) => status(store.collectPayment(v.rid, v.tableId, v.sessionId, 0, "upi", NOW, `staff-${i}`))));
    expect(results.filter((r) => r === undefined)).toHaveLength(1);
    expect((await payments(v.rid)).filter((p) => p.status === "succeeded")).toHaveLength(1);
  });

  it("keeps a split bill open until every share is confirmed", async () => {
    const split = await billedVisit(2);
    await store.payShare(split.tableId, split.sessionId, { partIndex: 0, method: "upi" }, NOW);
    await store.collectPayment(split.rid, split.tableId, split.sessionId, 1, "cash", NOW, "staff-1");
    expect((await store.staffView(split.rid, NOW)).floor[0].sessionId).toBe(split.sessionId);
    await store.collectPayment(split.rid, split.tableId, split.sessionId, 0, "upi", NOW, "staff-1");
    expect((await store.staffView(split.rid, NOW)).floor[0].state).toBe("free");
  });
});

describe("a share that changed on another phone", () => {
  it("is refused for the guest and for staff until they see the new amount", async () => {
    const v = await billedVisit();
    const [whole] = (await store.guestView(v.tableId, v.sessionId, NOW)).bill!.parts;
    const [half] = (await store.prepareBill(v.tableId, v.sessionId, { tipPercent: 0, splitCount: 2 })).parts;
    expect(half.amount).toBeLessThan(whole.amount);
    expect(await status(store.payShare(v.tableId, v.sessionId, { partIndex: 0, method: "upi", amount: whole.amount }, NOW))).toBe(409);
    expect(await status(store.collectPayment(v.rid, v.tableId, v.sessionId, 0, "cash", NOW, "staff-1", whole.amount))).toBe(409);
    expect(await payments(v.rid)).toHaveLength(0);
    const bill = await store.payShare(v.tableId, v.sessionId, { partIndex: 0, method: "upi", amount: half.amount }, NOW);
    expect(bill.parts[0].claimed).toMatchObject({ method: "upi" });
  });
});

describe("staff closing a table", () => {
  const floor = async (rid: string) => (await store.staffView(rid, NOW)).floor[0];

  it("can make the bill for guests who ask out loud, and keeps a split already chosen", async () => {
    const v = await orderedVisit();
    expect((await floor(v.rid)).canBill).toBe(true);
    const bill = await store.staffBill(v.rid, v.tableId, v.sessionId, NOW);
    expect(bill.parts).toHaveLength(1);
    expect((await floor(v.rid)).canBill).toBe(false);
    await store.prepareBill(v.tableId, v.sessionId, { tipPercent: 10, splitCount: 3 });
    const again = await store.staffBill(v.rid, v.tableId, v.sessionId, NOW);
    expect(again.parts).toHaveLength(3);
    expect(again.summary.tipPercent).toBe(10);
  });

  it("refuses to free a table with an open order or a payment to check", async () => {
    const open = await orderedVisit("placed");
    expect(await status(store.closeVisit(open.rid, open.tableId, open.sessionId, NOW, "staff-1"))).toBe(409);
    const claimed = await billedVisit();
    await store.payShare(claimed.tableId, claimed.sessionId, { partIndex: 0, method: "upi" }, NOW);
    expect(await status(store.closeVisit(claimed.rid, claimed.tableId, claimed.sessionId, NOW, "staff-1"))).toBe(409);
  });

  it("frees the table, reports what stayed unpaid and never records a payment", async () => {
    const v = await billedVisit();
    const total = (await store.guestView(v.tableId, v.sessionId, NOW)).bill!.summary.total;
    expect(await store.closeVisit(v.rid, v.tableId, v.sessionId, NOW, "staff-1")).toEqual({ label: "T1", unpaid: total });
    expect(await payments(v.rid)).toHaveLength(0);
    expect((await floor(v.rid)).state).toBe("free");
    expect((await store.ownerView(v.rid, NOW)).summary.collected).toBe(0);
    expect(await status(store.closeVisit(v.rid, v.tableId, v.sessionId, NOW, "staff-1"))).toBe(409);
  });

  it("cannot reach a table of another business", async () => {
    const [mine, theirs] = [await billedVisit(), await billedVisit()];
    expect(await status(store.closeVisit(mine.rid, theirs.tableId, theirs.sessionId, NOW, "staff-1"))).toBe(404);
    expect(await status(store.staffBill(mine.rid, theirs.tableId, theirs.sessionId, NOW))).toBe(404);
    expect((await floor(theirs.rid)).sessionId).toBe(theirs.sessionId);
  });
});
