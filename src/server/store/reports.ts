/** Sales figures over a range of days, in IST. Only confirmed money counts: a guest's claim is never a sale. */
import { and, eq, gte, ne, sql } from "drizzle-orm";
import { IST_OFFSET_MINUTES, startOfDay, type Paise, type PaymentMethod } from "@/domain";
import { getDb, schema as s } from "../db/client";
import { toDate } from "./repo";

const DAY_MS = 86_400_000;
export const REPORT_RANGES = [7, 30, 90] as const;
export type ReportRange = (typeof REPORT_RANGES)[number];

export interface DayTakings {
  /** Calendar day in IST, "2026-12-28". */
  date: string;
  collected: Paise;
}

export interface SalesReport {
  days: number;
  daily: DayTakings[];
  collected: Paise;
  /** Bills with every share paid, by the day the bill was made. */
  paidBills: number;
  averageBill: Paise;
  gst: Paise;
  tips: Paise;
  discounts: Paise;
  byMethod: { method: PaymentMethod; amount: Paise; payments: number }[];
  topDishes: { name: string; qty: number; sales: Paise }[];
}

const istDate = (at: number) => new Date(at + IST_OFFSET_MINUTES * 60_000).toISOString().slice(0, 10);

/** Money received per day for the last `days` days including today; quiet days are 0. */
export async function dailyTakings(restaurantId: string, days: number, now = Date.now()): Promise<DayTakings[]> {
  const db = await getDb();
  const since = startOfDay(now) - (days - 1) * DAY_MS;
  const day = sql<string>`to_char(${s.payments.createdAt} at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`;
  const rows = await db
    .select({ day, collected: sql`sum(${s.payments.amount})`.mapWith(Number) })
    .from(s.payments)
    .where(and(eq(s.payments.restaurantId, restaurantId), eq(s.payments.status, "succeeded"), gte(s.payments.createdAt, toDate(since))))
    .groupBy(day);
  const byDay = new Map(rows.map((r) => [r.day, r.collected]));
  return Array.from({ length: days }, (_, i) => {
    const date = istDate(since + i * DAY_MS);
    return { date, collected: byDay.get(date) ?? 0 };
  });
}

export async function salesReport(restaurantId: string, days: ReportRange, now = Date.now()): Promise<SalesReport> {
  const db = await getDb();
  const since = toDate(startOfDay(now) - (days - 1) * DAY_MS);
  const daily = await dailyTakings(restaurantId, days, now);
  const byMethod = await db
    .select({ method: s.payments.method, amount: sql`sum(${s.payments.amount})`.mapWith(Number), payments: sql<number>`count(*)::int` })
    .from(s.payments)
    .where(and(eq(s.payments.restaurantId, restaurantId), eq(s.payments.status, "succeeded"), gte(s.payments.createdAt, since)))
    .groupBy(s.payments.method)
    .orderBy(sql`2 desc`);
  const [paid] = await db
    .select({
      bills: sql<number>`count(*)::int`,
      total: sql`coalesce(sum(${s.bills.total}), 0)`.mapWith(Number),
      gst: sql`coalesce(sum(${s.bills.tax}), 0)`.mapWith(Number),
      tips: sql`coalesce(sum(${s.bills.tip}), 0)`.mapWith(Number),
      discounts: sql`coalesce(sum(${s.bills.discount}), 0)`.mapWith(Number),
    })
    .from(s.bills)
    .where(
      and(
        eq(s.bills.restaurantId, restaurantId),
        gte(s.bills.createdAt, since),
        sql`not exists (
          select 1 from bill_shares bs where bs.bill_id = ${s.bills.id}
          and not exists (select 1 from payments p where p.bill_share_id = bs.id and p.status = 'succeeded'))`,
      ),
    );
  const topDishes = await db
    .select({
      name: s.orderItems.nameSnapshot,
      qty: sql<number>`sum(${s.orderItems.qty})::int`,
      sales: sql`sum(${s.orderItems.qty} * ${s.orderItems.unitPricePaise})`.mapWith(Number),
    })
    .from(s.orderItems)
    .innerJoin(s.orders, eq(s.orders.id, s.orderItems.orderId))
    .where(and(eq(s.orders.restaurantId, restaurantId), ne(s.orders.status, "cancelled"), gte(s.orders.createdAt, since)))
    .groupBy(s.orderItems.nameSnapshot)
    .orderBy(sql`3 desc`, s.orderItems.nameSnapshot)
    .limit(10);
  return {
    days,
    daily,
    collected: daily.reduce((sum, d) => sum + d.collected, 0),
    paidBills: paid.bills,
    averageBill: paid.bills > 0 ? Math.round(paid.total / paid.bills) : 0,
    gst: paid.gst,
    tips: paid.tips,
    discounts: paid.discounts,
    byMethod: byMethod.map((m) => ({ ...m, method: m.method as PaymentMethod })),
    topDishes,
  };
}
