/**
 * Cafeteria use cases: outlet QR ordering, pickup tokens, institution subsidy and the day report.
 * Prices and subsidy are always computed on the server. Payment is pay-at-counter in this slice.
 */
import { and, asc, eq, gte, sql } from "drizzle-orm";
import {
  applySubsidy,
  InvalidCafeteriaTransitionError,
  nextPickupToken,
  priceCafeteriaCart,
  startOfDay,
  transitionCafeteriaOrder,
  type CafeteriaCartLine,
  type CafeteriaMenuItem,
  type CafeteriaOrderStatus,
  type EntitlementGroup,
} from "@/domain";
import { DEMO_CAFETERIA } from "../cafeteria-seed";
import { getDb, schema as s, type DbOrTx } from "../db/client";
import { StoreError } from "./errors";
import { newId, newToken, toDate, toMs } from "./repo";

export interface CafeteriaOutletSummary {
  id: string;
  name: string;
  vendorName: string;
  href: string;
}

export interface CafeteriaSiteView {
  now: number;
  site: { id: string; name: string; city: string; isDemo: boolean };
  outlets: CafeteriaOutletSummary[];
  demoMembers: { code: string; name: string; group: string }[];
}

export interface CafeteriaOutletView {
  now: number;
  site: { id: string; name: string; city: string; isDemo: boolean };
  outlet: { id: string; name: string; vendorName: string; token: string };
  menu: CafeteriaMenuItem[];
}

export interface CafeteriaQuote {
  member: { code: string; name: string; group: string };
  grossPaise: number;
  subsidyPaise: number;
  dinerPayablePaise: number;
  remainingCapPaise: number | null;
}

export interface CafeteriaOrderView {
  now: number;
  id: string;
  pickupToken: string;
  status: CafeteriaOrderStatus;
  outletName: string;
  memberName: string;
  memberCode: string;
  groupName: string;
  grossPaise: number;
  subsidyPaise: number;
  dinerPayablePaise: number;
  createdAt: number;
  lines: { name: string; qty: number; unitPricePaise: number }[];
}

export interface CafeteriaQueueView {
  now: number;
  siteName: string;
  outlet: { id: string; name: string };
  orders: CafeteriaOrderView[];
}

export interface InstitutionReport {
  now: number;
  site: { id: string; name: string; city: string; isDemo: boolean };
  orders: number;
  gmvPaise: number;
  subsidyPaise: number;
  dinerPaidPaise: number;
  byOutlet: { outletId: string; name: string; orders: number; gmvPaise: number; subsidyPaise: number }[];
  recent: CafeteriaOrderView[];
  groups: EntitlementGroup[];
  members: { code: string; name: string; group: string; active: boolean }[];
}

function toMenuItem(row: typeof s.cafeteriaMenuItems.$inferSelect): CafeteriaMenuItem {
  return {
    id: row.id,
    outletId: row.outletId,
    name: row.name,
    pricePaise: row.pricePaise,
    veg: row.veg,
    available: row.available,
  };
}

function toGroup(row: typeof s.entitlementGroups.$inferSelect): EntitlementGroup {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    percentCovered: row.percentCovered,
    dailyCapPaise: row.dailyCapPaise,
  };
}

async function loadOrderView(orderId: string, now: number): Promise<CafeteriaOrderView> {
  const db = await getDb();
  const [order] = await db.select().from(s.cafeteriaOrders).where(eq(s.cafeteriaOrders.id, orderId));
  if (!order) throw new StoreError(404, "Order not found");
  const [outlet] = await db.select().from(s.cafeteriaOutlets).where(eq(s.cafeteriaOutlets.id, order.outletId));
  const [member] = await db.select().from(s.cafeteriaMembers).where(eq(s.cafeteriaMembers.id, order.memberId));
  const [group] = await db.select().from(s.entitlementGroups).where(eq(s.entitlementGroups.id, member.groupId));
  const lines = await db.select().from(s.cafeteriaOrderItems).where(eq(s.cafeteriaOrderItems.orderId, order.id));
  return {
    now,
    id: order.id,
    pickupToken: order.pickupToken,
    status: order.status as CafeteriaOrderStatus,
    outletName: outlet.name,
    memberName: member.displayName,
    memberCode: member.employeeCode,
    groupName: group.name,
    grossPaise: order.grossPaise,
    subsidyPaise: order.subsidyPaise,
    dinerPayablePaise: order.dinerPayablePaise,
    createdAt: toMs(order.createdAt),
    lines: lines.map((line) => ({ name: line.nameSnapshot, qty: line.qty, unitPricePaise: line.unitPricePaise })),
  };
}

export async function cafeteriaSiteView(now = Date.now()): Promise<CafeteriaSiteView> {
  const db = await getDb();
  const [site] = await db.select().from(s.cafeteriaSites).where(eq(s.cafeteriaSites.id, DEMO_CAFETERIA.id));
  if (!site) throw new StoreError(404, "Cafeteria demo is not seeded");
  const outlets = await db
    .select()
    .from(s.cafeteriaOutlets)
    .where(and(eq(s.cafeteriaOutlets.siteId, site.id), eq(s.cafeteriaOutlets.active, true)))
    .orderBy(asc(s.cafeteriaOutlets.sortOrder));
  const members = await db.select().from(s.cafeteriaMembers).where(eq(s.cafeteriaMembers.siteId, site.id));
  const groups = await db.select().from(s.entitlementGroups).where(eq(s.entitlementGroups.siteId, site.id));
  const groupName = new Map(groups.map((g) => [g.id, g.name]));
  return {
    now,
    site: { id: site.id, name: site.name, city: site.city, isDemo: site.isDemo },
    outlets: outlets.map((o) => ({ id: o.id, name: o.name, vendorName: o.vendorName, href: `/c/${o.qrToken}` })),
    demoMembers: members.map((m) => ({ code: m.employeeCode, name: m.displayName, group: groupName.get(m.groupId) ?? m.groupId })),
  };
}

export async function outletByToken(token: string) {
  const db = await getDb();
  const [outlet] = await db.select().from(s.cafeteriaOutlets).where(eq(s.cafeteriaOutlets.qrToken, token));
  if (!outlet || !outlet.active) throw new StoreError(404, "This counter link is not valid");
  return outlet;
}

export async function cafeteriaOutletView(token: string, now = Date.now()): Promise<CafeteriaOutletView> {
  const db = await getDb();
  const outlet = await outletByToken(token);
  const [site] = await db.select().from(s.cafeteriaSites).where(eq(s.cafeteriaSites.id, outlet.siteId));
  const menu = await db
    .select()
    .from(s.cafeteriaMenuItems)
    .where(eq(s.cafeteriaMenuItems.outletId, outlet.id))
    .orderBy(asc(s.cafeteriaMenuItems.sortOrder));
  return {
    now,
    site: { id: site.id, name: site.name, city: site.city, isDemo: site.isDemo },
    outlet: { id: outlet.id, name: outlet.name, vendorName: outlet.vendorName, token: outlet.qrToken },
    menu: menu.map(toMenuItem),
  };
}

async function memberForCode(db: DbOrTx, siteId: string, employeeCode: string) {
  const code = employeeCode.trim().toUpperCase();
  const [member] = await db
    .select()
    .from(s.cafeteriaMembers)
    .where(and(eq(s.cafeteriaMembers.siteId, siteId), eq(s.cafeteriaMembers.employeeCode, code)));
  if (!member || !member.active) throw new StoreError(404, "That campus ID is not on this site");
  const [group] = await db.select().from(s.entitlementGroups).where(eq(s.entitlementGroups.id, member.groupId));
  return { member, group: toGroup(group) };
}

async function subsidisedToday(db: DbOrTx, memberId: string, now: number): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`coalesce(sum(${s.subsidyLedger.amountPaise}), 0)::int` })
    .from(s.subsidyLedger)
    .where(and(eq(s.subsidyLedger.memberId, memberId), gte(s.subsidyLedger.createdAt, toDate(startOfDay(now)))));
  return row?.n ?? 0;
}

export async function quoteCafeteriaOrder(
  token: string,
  employeeCode: string,
  cart: CafeteriaCartLine[],
  now = Date.now(),
): Promise<CafeteriaQuote> {
  const view = await cafeteriaOutletView(token, now);
  let priced;
  try {
    priced = priceCafeteriaCart(view.menu, cart);
  } catch (err) {
    throw new StoreError(400, err instanceof Error ? err.message : "Invalid cart");
  }
  const db = await getDb();
  const { member, group } = await memberForCode(db, view.site.id, employeeCode);
  const split = applySubsidy({
    grossPaise: priced.grossPaise,
    group,
    alreadySubsidisedTodayPaise: await subsidisedToday(db, member.id, now),
  });
  return {
    member: { code: member.employeeCode, name: member.displayName, group: group.name },
    grossPaise: split.grossPaise,
    subsidyPaise: split.subsidyPaise,
    dinerPayablePaise: split.dinerPayablePaise,
    remainingCapPaise: split.remainingCapPaise,
  };
}

export async function placeCafeteriaOrder(
  token: string,
  employeeCode: string,
  cart: CafeteriaCartLine[],
  now = Date.now(),
): Promise<CafeteriaOrderView> {
  const db = await getDb();
  const view = await cafeteriaOutletView(token, now);
  let priced;
  try {
    priced = priceCafeteriaCart(view.menu, cart);
  } catch (err) {
    throw new StoreError(400, err instanceof Error ? err.message : "Invalid cart");
  }
  const { member, group } = await memberForCode(db, view.site.id, employeeCode);

  const orderId = await db.transaction(async (tx) => {
    const used = await subsidisedToday(tx, member.id, now);
    const split = applySubsidy({
      grossPaise: priced.grossPaise,
      group,
      alreadySubsidisedTodayPaise: used,
    });
    const [{ n }] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(s.cafeteriaOrders)
      .where(and(eq(s.cafeteriaOrders.siteId, view.site.id), gte(s.cafeteriaOrders.createdAt, toDate(startOfDay(now)))));
    const id = newId("cord");
    await tx.insert(s.cafeteriaOrders).values({
      id,
      siteId: view.site.id,
      outletId: view.outlet.id,
      memberId: member.id,
      pickupToken: nextPickupToken((n ?? 0) + 1),
      status: "placed",
      grossPaise: split.grossPaise,
      subsidyPaise: split.subsidyPaise,
      dinerPayablePaise: split.dinerPayablePaise,
      createdAt: toDate(now),
    });
    await tx.insert(s.cafeteriaOrderItems).values(
      priced.lines.map((line) => ({
        orderId: id,
        itemId: line.item.id,
        nameSnapshot: line.item.name,
        unitPricePaise: line.item.pricePaise,
        qty: line.qty,
      })),
    );
    if (split.subsidyPaise > 0) {
      await tx.insert(s.subsidyLedger).values({
        id: newId("sub"),
        siteId: view.site.id,
        orderId: id,
        memberId: member.id,
        groupId: group.id,
        amountPaise: split.subsidyPaise,
        createdAt: toDate(now),
      });
    }
    return id;
  });

  return loadOrderView(orderId, now);
}

export async function cafeteriaOrderForToken(token: string, orderId: string, now = Date.now()): Promise<CafeteriaOrderView> {
  const outlet = await outletByToken(token);
  const db = await getDb();
  const [order] = await db.select().from(s.cafeteriaOrders).where(eq(s.cafeteriaOrders.id, orderId));
  if (!order || order.outletId !== outlet.id) throw new StoreError(404, "Order not found");
  return loadOrderView(orderId, now);
}

export async function cafeteriaQueue(outletId: string, now = Date.now()): Promise<CafeteriaQueueView> {
  const db = await getDb();
  const [outlet] = await db.select().from(s.cafeteriaOutlets).where(eq(s.cafeteriaOutlets.id, outletId));
  if (!outlet) throw new StoreError(404, "Counter not found");
  const [site] = await db.select().from(s.cafeteriaSites).where(eq(s.cafeteriaSites.id, outlet.siteId));
  const rows = await db
    .select()
    .from(s.cafeteriaOrders)
    .where(eq(s.cafeteriaOrders.outletId, outlet.id))
    .orderBy(asc(s.cafeteriaOrders.createdAt));
  const open = rows.filter((row) => row.status !== "collected" && row.status !== "cancelled");
  return {
    now,
    siteName: site.name,
    outlet: { id: outlet.id, name: outlet.name },
    orders: await Promise.all(open.map((row) => loadOrderView(row.id, now))),
  };
}

export async function setCafeteriaOrderStatus(
  orderId: string,
  to: CafeteriaOrderStatus,
  now = Date.now(),
): Promise<CafeteriaOrderView> {
  const db = await getDb();
  const [order] = await db.select().from(s.cafeteriaOrders).where(eq(s.cafeteriaOrders.id, orderId));
  if (!order) throw new StoreError(404, "Order not found");
  try {
    transitionCafeteriaOrder(order.status as CafeteriaOrderStatus, to);
  } catch (err) {
    if (err instanceof InvalidCafeteriaTransitionError) throw new StoreError(409, err.message);
    throw err;
  }
  await db.update(s.cafeteriaOrders).set({ status: to }).where(eq(s.cafeteriaOrders.id, orderId));
  return loadOrderView(orderId, now);
}

export async function institutionReport(now = Date.now()): Promise<InstitutionReport> {
  const db = await getDb();
  const [site] = await db.select().from(s.cafeteriaSites).where(eq(s.cafeteriaSites.id, DEMO_CAFETERIA.id));
  if (!site) throw new StoreError(404, "Cafeteria demo is not seeded");
  const dayStart = toDate(startOfDay(now));
  const orders = await db
    .select()
    .from(s.cafeteriaOrders)
    .where(and(eq(s.cafeteriaOrders.siteId, site.id), gte(s.cafeteriaOrders.createdAt, dayStart)));
  const outlets = await db
    .select()
    .from(s.cafeteriaOutlets)
    .where(eq(s.cafeteriaOutlets.siteId, site.id))
    .orderBy(asc(s.cafeteriaOutlets.sortOrder));
  const groups = await db.select().from(s.entitlementGroups).where(eq(s.entitlementGroups.siteId, site.id));
  const members = await db.select().from(s.cafeteriaMembers).where(eq(s.cafeteriaMembers.siteId, site.id));
  const groupName = new Map(groups.map((g) => [g.id, g.name]));
  const live = orders.filter((o) => o.status !== "cancelled");
  return {
    now,
    site: { id: site.id, name: site.name, city: site.city, isDemo: site.isDemo },
    orders: live.length,
    gmvPaise: live.reduce((sum, o) => sum + o.grossPaise, 0),
    subsidyPaise: live.reduce((sum, o) => sum + o.subsidyPaise, 0),
    dinerPaidPaise: live.reduce((sum, o) => sum + o.dinerPayablePaise, 0),
    byOutlet: outlets.map((outlet) => {
      const mine = live.filter((o) => o.outletId === outlet.id);
      return {
        outletId: outlet.id,
        name: outlet.name,
        orders: mine.length,
        gmvPaise: mine.reduce((sum, o) => sum + o.grossPaise, 0),
        subsidyPaise: mine.reduce((sum, o) => sum + o.subsidyPaise, 0),
      };
    }),
    recent: await Promise.all(live.slice(-8).reverse().map((o) => loadOrderView(o.id, now))),
    groups: groups.map(toGroup),
    members: members.map((m) => ({
      code: m.employeeCode,
      name: m.displayName,
      group: groupName.get(m.groupId) ?? m.groupId,
      active: m.active,
    })),
  };
}

export { newToken as newCafeteriaToken };
