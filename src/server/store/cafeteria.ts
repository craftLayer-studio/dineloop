/**
 * Cafeteria use cases: outlet QR ordering, pickup tokens, institution subsidy and the day report.
 * Prices and subsidy are always computed on the server. Payment is pay-at-counter in this slice.
 */
import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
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
  type EntitlementKind,
} from "@/domain";
import { DEMO_CAFETERIA } from "../cafeteria-seed";
import { getDb, schema as s, type DbOrTx } from "../db/client";
import { currentSiteId } from "../db/scope";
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
  counterPaidAt: number | null;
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
  byOutlet: {
    outletId: string;
    name: string;
    vendorName: string;
    active: boolean;
    orders: number;
    gmvPaise: number;
    subsidyPaise: number;
  }[];
  recent: CafeteriaOrderView[];
  groups: EntitlementGroup[];
  members: { code: string; name: string; group: string; groupId: string; active: boolean }[];
}

/** Caps institution daily subsidy at ₹10,000 so a typo cannot wipe the campus budget. */
export const MAX_DAILY_CAP_PAISE = 1_000_000;

const EMPLOYEE_CODE = /^[A-Z0-9][A-Z0-9_-]{0,19}$/;
const ENTITLEMENT_KINDS: readonly EntitlementKind[] = ["full", "part", "none"];

/** The campus this call may use: the one the route opened, otherwise the public demo. */
const siteId = () => currentSiteId() ?? DEMO_CAFETERIA.id;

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
    counterPaidAt: order.counterPaidAt ? toMs(order.counterPaidAt) : null,
    createdAt: toMs(order.createdAt),
    lines: lines.map((line) => ({ name: line.nameSnapshot, qty: line.qty, unitPricePaise: line.unitPricePaise })),
  };
}

export async function cafeteriaSiteView(now = Date.now()): Promise<CafeteriaSiteView> {
  const db = await getDb();
  const [site] = await db.select().from(s.cafeteriaSites).where(eq(s.cafeteriaSites.id, siteId()));
  if (!site) throw new StoreError(404, "This campus is not set up");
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

/** Every counter of the campus for its staff, paused ones too. */
export async function campusCounters() {
  const db = await getDb();
  const rows = await db.select().from(s.cafeteriaOutlets).where(eq(s.cafeteriaOutlets.siteId, siteId())).orderBy(asc(s.cafeteriaOutlets.sortOrder));
  return rows.map((o) => ({ id: o.id, name: o.name, active: o.active }));
}

/** The counter behind a QR token. A paused counter is still found, so diners can follow an order they placed. */
export async function outletByToken(token: string) {
  const db = await getDb();
  const [outlet] = await db.select().from(s.cafeteriaOutlets).where(eq(s.cafeteriaOutlets.qrToken, token));
  if (!outlet) throw new StoreError(404, "This counter link is not valid");
  return outlet;
}

export async function cafeteriaOutletView(token: string, now = Date.now()): Promise<CafeteriaOutletView> {
  const db = await getDb();
  const outlet = await outletByToken(token);
  if (!outlet.active) throw new StoreError(409, "This counter is not taking orders right now.");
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
  return Math.max(0, row?.n ?? 0);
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

  const orderId = await insertCafeteriaOrder(db, {
    siteId: view.site.id,
    outletId: view.outlet.id,
    memberId: member.id,
    groupId: group.id,
    group,
    priced,
    now,
  });

  return loadOrderView(orderId, now);
}

function isUniqueViolation(err: unknown): boolean {
  const seen = new Set<unknown>();
  let current: unknown = err;
  while (current && typeof current === "object" && !seen.has(current)) {
    seen.add(current);
    const code = (current as { code?: unknown }).code;
    if (code === "23505") return true;
    const message = (current as { message?: unknown }).message;
    if (typeof message === "string" && /cafeteria_orders_site_token|duplicate key|unique/i.test(message)) return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

async function insertCafeteriaOrder(
  db: Awaited<ReturnType<typeof getDb>>,
  input: {
    siteId: string;
    outletId: string;
    memberId: string;
    groupId: string;
    group: EntitlementGroup;
    priced: ReturnType<typeof priceCafeteriaCart>;
    now: number;
  },
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await db.transaction(async (tx) => {
        // Serialize token minting per site so two checkouts cannot both read the same sequence.
        await tx.select({ id: s.cafeteriaSites.id }).from(s.cafeteriaSites).where(eq(s.cafeteriaSites.id, input.siteId)).for("update");
        const used = await subsidisedToday(tx, input.memberId, input.now);
        const split = applySubsidy({
          grossPaise: input.priced.grossPaise,
          group: input.group,
          alreadySubsidisedTodayPaise: used,
        });
        // Site-wide sequence: tokens stay unique across IST days under (site_id, pickup_token).
        const [{ n }] = await tx
          .select({ n: sql<number>`count(*)::int` })
          .from(s.cafeteriaOrders)
          .where(eq(s.cafeteriaOrders.siteId, input.siteId));
        const id = newId("cord");
        await tx.insert(s.cafeteriaOrders).values({
          id,
          siteId: input.siteId,
          outletId: input.outletId,
          memberId: input.memberId,
          pickupToken: nextPickupToken((n ?? 0) + 1),
          status: "placed",
          grossPaise: split.grossPaise,
          subsidyPaise: split.subsidyPaise,
          dinerPayablePaise: split.dinerPayablePaise,
          counterPaidAt: null,
          createdAt: toDate(input.now),
        });
        await tx.insert(s.cafeteriaOrderItems).values(
          input.priced.lines.map((line) => ({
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
            siteId: input.siteId,
            orderId: id,
            memberId: input.memberId,
            groupId: input.groupId,
            amountPaise: split.subsidyPaise,
            createdAt: toDate(input.now),
          });
        }
        return id;
      });
    } catch (err) {
      lastError = err;
      if (!isUniqueViolation(err) || attempt === 4) throw err;
    }
  }
  throw lastError;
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

function paymentConfirmed(order: typeof s.cafeteriaOrders.$inferSelect): boolean {
  return order.dinerPayablePaise === 0 || order.counterPaidAt !== null;
}

export async function confirmCafeteriaCounterPayment(orderId: string, now = Date.now()): Promise<CafeteriaOrderView> {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [order] = await tx.select().from(s.cafeteriaOrders).where(eq(s.cafeteriaOrders.id, orderId)).for("update");
    if (!order) throw new StoreError(404, "Order not found");
    if (order.status === "cancelled") throw new StoreError(409, "Cannot confirm payment on a cancelled order");
    if (order.dinerPayablePaise === 0) return;
    if (order.counterPaidAt) return;
    await tx.update(s.cafeteriaOrders).set({ counterPaidAt: toDate(now) }).where(eq(s.cafeteriaOrders.id, orderId));
  });
  return loadOrderView(orderId, now);
}

export async function setCafeteriaOrderStatus(
  orderId: string,
  to: CafeteriaOrderStatus,
  now = Date.now(),
  opts: { confirmCounterPayment?: boolean } = {},
): Promise<CafeteriaOrderView> {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [order] = await tx.select().from(s.cafeteriaOrders).where(eq(s.cafeteriaOrders.id, orderId)).for("update");
    if (!order) throw new StoreError(404, "Order not found");
    try {
      transitionCafeteriaOrder(order.status as CafeteriaOrderStatus, to);
    } catch (err) {
      if (err instanceof InvalidCafeteriaTransitionError) throw new StoreError(409, err.message);
      throw err;
    }
    const patch: { status: CafeteriaOrderStatus; counterPaidAt?: Date } = { status: to };
    if (to === "collected" && !paymentConfirmed(order)) {
      if (!opts.confirmCounterPayment) {
        throw new StoreError(409, "Confirm counter payment before collecting this order");
      }
      patch.counterPaidAt = toDate(now);
    }
    await tx.update(s.cafeteriaOrders).set(patch).where(eq(s.cafeteriaOrders.id, orderId));
    if (to === "cancelled" && order.subsidyPaise !== 0) {
      const [member] = await tx.select().from(s.cafeteriaMembers).where(eq(s.cafeteriaMembers.id, order.memberId));
      await tx.insert(s.subsidyLedger).values({
        id: newId("sub"),
        siteId: order.siteId,
        orderId: order.id,
        memberId: order.memberId,
        groupId: member.groupId,
        amountPaise: -order.subsidyPaise,
        // Keep the reverse on the original order day so a next-day cancel cannot make today's cap go negative.
        createdAt: order.createdAt,
      });
    }
  });
  return loadOrderView(orderId, now);
}

export async function institutionReport(now = Date.now()): Promise<InstitutionReport> {
  const db = await getDb();
  const [site] = await db.select().from(s.cafeteriaSites).where(eq(s.cafeteriaSites.id, siteId()));
  if (!site) throw new StoreError(404, "This campus is not set up");
  const dayStart = toDate(startOfDay(now));
  const orders = await db
    .select()
    .from(s.cafeteriaOrders)
    .where(and(eq(s.cafeteriaOrders.siteId, site.id), gte(s.cafeteriaOrders.createdAt, dayStart)))
    .orderBy(desc(s.cafeteriaOrders.createdAt));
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
    dinerPaidPaise: live
      .filter((o) => o.counterPaidAt !== null)
      .reduce((sum, o) => sum + o.dinerPayablePaise, 0),
    byOutlet: outlets.map((outlet) => {
      const mine = live.filter((o) => o.outletId === outlet.id);
      return {
        outletId: outlet.id,
        name: outlet.name,
        vendorName: outlet.vendorName,
        active: outlet.active,
        orders: mine.length,
        gmvPaise: mine.reduce((sum, o) => sum + o.grossPaise, 0),
        subsidyPaise: mine.reduce((sum, o) => sum + o.subsidyPaise, 0),
      };
    }),
    recent: await Promise.all(live.slice(0, 8).map((o) => loadOrderView(o.id, now))),
    groups: groups.map(toGroup),
    members: members.map((m) => ({
      code: m.employeeCode,
      name: m.displayName,
      group: groupName.get(m.groupId) ?? m.groupId,
      groupId: m.groupId,
      active: m.active,
    })),
  };
}

async function requireSite() {
  const db = await getDb();
  const [site] = await db.select().from(s.cafeteriaSites).where(eq(s.cafeteriaSites.id, siteId()));
  if (!site) throw new StoreError(404, "This campus is not set up");
  return { db, site };
}

export async function setCafeteriaOutletActive(outletId: string, active: boolean, now = Date.now()): Promise<InstitutionReport> {
  if (typeof active !== "boolean") throw new StoreError(400, "active must be true or false");
  const { db, site } = await requireSite();
  const [outlet] = await db.select().from(s.cafeteriaOutlets).where(eq(s.cafeteriaOutlets.id, outletId));
  if (!outlet || outlet.siteId !== site.id) throw new StoreError(404, "Counter not found");
  await db.update(s.cafeteriaOutlets).set({ active }).where(eq(s.cafeteriaOutlets.id, outlet.id));
  return institutionReport(now);
}

function normalizeEmployeeCode(raw: string): string {
  const code = raw.trim().toUpperCase();
  if (!EMPLOYEE_CODE.test(code)) throw new StoreError(400, "Employee code must be 1–20 letters, digits, _ or -");
  return code;
}

function normalizeDisplayName(raw: string): string {
  const name = raw.trim();
  if (name.length < 1 || name.length > 80) throw new StoreError(400, "Name must be 1–80 characters");
  return name;
}

export async function upsertCafeteriaMember(
  input: { employeeCode: string; displayName: string; groupId: string; active: boolean },
  now = Date.now(),
): Promise<InstitutionReport> {
  if (typeof input.active !== "boolean") throw new StoreError(400, "active must be true or false");
  const code = normalizeEmployeeCode(input.employeeCode);
  const displayName = normalizeDisplayName(input.displayName);
  const groupId = input.groupId.trim();
  if (!groupId) throw new StoreError(400, "groupId is required");

  const { db, site } = await requireSite();
  const [group] = await db.select().from(s.entitlementGroups).where(eq(s.entitlementGroups.id, groupId));
  if (!group || group.siteId !== site.id) throw new StoreError(400, "That meal group is not on this campus");

  const [existing] = await db
    .select()
    .from(s.cafeteriaMembers)
    .where(and(eq(s.cafeteriaMembers.siteId, site.id), eq(s.cafeteriaMembers.employeeCode, code)));
  if (existing) {
    await db
      .update(s.cafeteriaMembers)
      .set({ displayName, groupId: group.id, active: input.active })
      .where(eq(s.cafeteriaMembers.id, existing.id));
  } else {
    await db.insert(s.cafeteriaMembers).values({
      id: newId("mem"),
      siteId: site.id,
      employeeCode: code,
      displayName,
      groupId: group.id,
      active: input.active,
    });
  }
  return institutionReport(now);
}

function normalizeGroupPatch(input: {
  kind: string;
  percentCovered: number;
  dailyCapPaise: number | null;
}): { kind: EntitlementKind; percentCovered: number; dailyCapPaise: number | null } {
  if (!ENTITLEMENT_KINDS.includes(input.kind as EntitlementKind)) {
    throw new StoreError(400, "kind must be full, part or none");
  }
  const kind = input.kind as EntitlementKind;
  if (!Number.isInteger(input.percentCovered) || input.percentCovered < 0 || input.percentCovered > 100) {
    throw new StoreError(400, "percentCovered must be a whole number from 0 to 100");
  }
  if (input.dailyCapPaise !== null) {
    if (!Number.isInteger(input.dailyCapPaise) || input.dailyCapPaise < 0 || input.dailyCapPaise > MAX_DAILY_CAP_PAISE) {
      throw new StoreError(400, `dailyCapPaise must be null or a whole number of paise from 0 to ${MAX_DAILY_CAP_PAISE}`);
    }
  }
  const percentCovered = kind === "full" ? 100 : kind === "none" ? 0 : input.percentCovered;
  const dailyCapPaise = kind === "none" ? null : input.dailyCapPaise;
  return { kind, percentCovered, dailyCapPaise };
}

export async function updateEntitlementGroup(
  groupId: string,
  input: { kind: string; percentCovered: number; dailyCapPaise: number | null },
  now = Date.now(),
): Promise<InstitutionReport> {
  const patch = normalizeGroupPatch(input);
  const { db, site } = await requireSite();
  const [group] = await db.select().from(s.entitlementGroups).where(eq(s.entitlementGroups.id, groupId));
  if (!group || group.siteId !== site.id) throw new StoreError(404, "Meal group not found");
  await db
    .update(s.entitlementGroups)
    .set({ kind: patch.kind, percentCovered: patch.percentCovered, dailyCapPaise: patch.dailyCapPaise })
    .where(eq(s.entitlementGroups.id, group.id));
  return institutionReport(now);
}

export { newToken as newCafeteriaToken };
