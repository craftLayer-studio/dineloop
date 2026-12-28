import { beforeAll, describe, expect, it } from "vitest";
import { eq, ne } from "drizzle-orm";
import { rootDb, schema } from "../db/client";
import { DEMO_RESTAURANT } from "../seed";
import { dailyTakings, ownerView, resetDemo, salesReport } from ".";

const NOW = Date.UTC(2026, 10, 19, 8, 0);
const RID = DEMO_RESTAURANT.id;

describe("sales reports", () => {
  beforeAll(() => resetDemo(NOW));

  it("lists every day of the range, oldest first, ending today in IST", async () => {
    const days = await dailyTakings(RID, 7, NOW);
    expect(days.map((d) => d.date)).toEqual(["2026-11-13", "2026-11-14", "2026-11-15", "2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19"]);
    // 20:00 UTC on the 18th is already the 19th in India.
    expect((await dailyTakings(RID, 1, Date.UTC(2026, 10, 18, 20, 0)))[0].date).toBe("2026-11-19");
  });

  it("agrees with the owner's Today screen", async () => {
    const [today] = await dailyTakings(RID, 1, NOW);
    expect(today.collected).toBe((await ownerView(RID, NOW)).summary.collected);
  });

  it("adds up: days, methods and totals describe the same money", async () => {
    const r = await salesReport(RID, 90, NOW);
    expect(r.daily).toHaveLength(90);
    expect(r.collected).toBeGreaterThan(0);
    expect(r.byMethod.reduce((sum, m) => sum + m.amount, 0)).toBe(r.collected);
    expect(r.paidBills).toBeGreaterThan(0);
    expect(r.topDishes[0].sales).toBeGreaterThanOrEqual(r.topDishes[1].sales);
  });

  it("shows money on each of the last seven demo days", async () => {
    expect((await dailyTakings(RID, 7, NOW)).every((d) => d.collected > 0)).toBe(true);
  });

  it("adds up sales above two crore rupees", async () => {
    const db = await rootDb();
    const [{ id }] = await db.select({ id: schema.payments.id }).from(schema.payments).limit(1);
    await db.update(schema.payments).set({ amount: 2_000_000_000 }).where(eq(schema.payments.id, id));
    const [other] = await db.select({ id: schema.payments.id }).from(schema.payments).where(ne(schema.payments.id, id)).limit(1);
    await db.update(schema.payments).set({ amount: 2_000_000_000 }).where(eq(schema.payments.id, other.id));
    expect((await salesReport(RID, 90, NOW)).collected).toBeGreaterThan(4_000_000_000);
  });
});
