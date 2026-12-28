/**
 * DineLoop growth at the table: consented phone capture, stamps, coupons, spin the wheel and what a guest sees
 * of them. The owner's side (customers, campaigns, alerts, loyalty numbers) is in `crm.ts`.
 */
import { randomInt } from "node:crypto";
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import {
  checkCoupon,
  completesCard,
  computeBill,
  CONSENT_NOTICE_VERSION,
  COUPON_VALID_DAYS,
  couponCode,
  currentConsent,
  formatINR,
  isFullyPaid,
  maskPhone,
  normalizeIndianMobile,
  spinWheel,
  STAMP_REWARD,
  stampsOnCard,
  STAMPS_PER_CARD,
  WHEEL_PRIZES,
  type Bill,
  type ConsentChannel,
  type ConsentPurpose,
  type Coupon,
  type CouponKind,
  type CouponSource,
} from "@/domain";
import { getDb, rootDb, schema as s, withTenant, type DbOrTx, type Tx } from "../db/client";
import { messaging } from "../messaging";
import { StoreError } from "./errors";
import { featureOn } from "./organizations";
import { loadBills, loadOrders, loadRestaurant, loadTable, newId, newToken, toDate, toMs } from "./repo";

const DAY = 86_400_000;
const rand = () => randomInt(0, 1_000_000) / 1_000_000;

type CouponRow = typeof s.coupons.$inferSelect;

export function toCoupon(row: CouponRow): Coupon {
  return {
    code: row.code,
    kind: row.kind,
    value: row.value,
    label: row.label,
    minBill: row.minBill,
    maxDiscount: row.maxDiscount ?? undefined,
    validFrom: toMs(row.validFrom),
    validTo: toMs(row.validTo),
    wonSessionId: row.wonSessionId ?? undefined,
    redeemedSessionId: row.redeemedSessionId ?? undefined,
  };
}

export function codePrefix(restaurantName: string): string {
  const letters = restaurantName
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
  return (letters || "DL").slice(0, 3);
}

export async function issueCoupon(
  db: DbOrTx,
  input: {
    restaurantId: string;
    prefix: string;
    kind: CouponKind;
    value: number;
    label: string;
    minBill: number;
    maxDiscount?: number;
    source: CouponSource;
    customerId?: string;
    campaignId?: string;
    wonSessionId?: string;
    now: number;
  },
): Promise<CouponRow> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const [row] = await db
      .insert(s.coupons)
      .values({
        id: newId("cpn"),
        restaurantId: input.restaurantId,
        code: couponCode(input.prefix, rand),
        kind: input.kind,
        value: input.value,
        label: input.label,
        minBill: input.minBill,
        maxDiscount: input.maxDiscount ?? null,
        validFrom: toDate(input.now),
        validTo: toDate(input.now + COUPON_VALID_DAYS * DAY),
        source: input.source,
        customerId: input.customerId ?? null,
        campaignId: input.campaignId ?? null,
        wonSessionId: input.wonSessionId ?? null,
        createdAt: toDate(input.now),
      })
      .onConflictDoNothing()
      .returning();
    if (row) return row;
  }
  throw new Error("Could not issue a unique coupon code");
}

// Consent and phone capture ------------------------------------------------------------------------------

export async function consentState(db: DbOrTx, customerId: string) {
  const rows = await db.select().from(s.consentRecords).where(eq(s.consentRecords.customerId, customerId));
  return currentConsent(rows.map((r) => ({ purpose: r.purpose, granted: r.granted, at: toMs(r.createdAt) })));
}

async function recordConsent(
  db: DbOrTx,
  input: { restaurantId: string; customerId: string; purpose: ConsentPurpose; granted: boolean; channel: ConsentChannel; sessionId?: string; now: number },
) {
  await db.insert(s.consentRecords).values({
    id: newId("con"),
    restaurantId: input.restaurantId,
    customerId: input.customerId,
    purpose: input.purpose,
    granted: input.granted,
    noticeVersion: CONSENT_NOTICE_VERSION,
    channel: input.channel,
    sessionId: input.sessionId ?? null,
    createdAt: toDate(input.now),
  });
}

/**
 * A guest gives their phone number at the table, with a separate yes/no for each purpose. Unticked boxes never
 * grant anything. Nobody has proved the number is theirs, so on a number saved earlier the first save of a visit
 * cannot rename the person or withdraw their consent; changing the choices again in the same visit can.
 */
export async function captureCustomer(
  tableId: string,
  sessionId: string,
  input: { phone: string; name?: string; consentService: boolean; consentMarketing: boolean },
  now = Date.now(),
): Promise<{ customerId: string }> {
  const phone = normalizeIndianMobile(input.phone);
  if (!phone) throw new StoreError(400, "Enter a 10-digit Indian mobile number.");
  const name = input.name?.trim().slice(0, 60) || undefined;
  const db = await getDb();
  return db.transaction(async (tx) => {
    const table = await loadTable(tx, tableId);
    const rid = table.restaurantId;
    const [sessionRow] = await tx
      .select()
      .from(s.tableSessions)
      .where(and(eq(s.tableSessions.id, sessionId), eq(s.tableSessions.tableId, table.id), eq(s.tableSessions.restaurantId, rid)))
      .for("update"); // guests who save at the same moment take turns, or each would pass the seat count below
    if (!sessionRow) throw new StoreError(404, "This table visit has ended. Scan the QR code again.");

    await tx
      .insert(s.customers)
      .values({ id: newId("cus"), restaurantId: rid, phone, name: name ?? null, optOutToken: newToken(), createdAt: toDate(now) })
      .onConflictDoNothing();
    const [customer] = await tx
      .select()
      .from(s.customers)
      .where(and(eq(s.customers.restaurantId, rid), eq(s.customers.phone, phone)));
    if (name && !customer.name) await tx.update(s.customers).set({ name }).where(eq(s.customers.id, customer.id));

    const linked = await tx
      .insert(s.customerVisits)
      .values({ restaurantId: rid, customerId: customer.id, sessionId, linkedAt: toDate(now) })
      .onConflictDoNothing()
      .returning({ customerId: s.customerVisits.customerId });
    const isFirstSave = linked.length > 0;
    const saved = await tx.select({ id: s.customerVisits.customerId }).from(s.customerVisits).where(eq(s.customerVisits.sessionId, sessionId));
    // Every saved number earns a stamp for the visit, so there can be no more of them than seats.
    if (saved.length > table.seats) throw new StoreError(409, "Everyone at this table has already saved a number.");
    const before = await consentState(tx, customer.id);
    const wanted: Record<ConsentPurpose, boolean> = { service: input.consentService, marketing: input.consentMarketing };
    for (const purpose of ["service", "marketing"] as const) {
      if (wanted[purpose] !== before[purpose] && (wanted[purpose] || !isFirstSave)) {
        await recordConsent(tx, { restaurantId: rid, customerId: customer.id, purpose, granted: wanted[purpose], channel: "qr_web", sessionId, now });
      }
    }
    // The spin-wheel prize of this visit belongs to the guest who now identified themselves.
    await tx
      .update(s.coupons)
      .set({ customerId: customer.id })
      .where(and(eq(s.coupons.restaurantId, rid), eq(s.coupons.wonSessionId, sessionId), isNull(s.coupons.customerId)));

    const bills = await loadBills(tx, rid, { sessionIds: [sessionId] });
    if (bills[0] && isFullyPaid(bills[0])) await onVisitPaid(tx, rid, sessionId, bills[0], now);
    return { customerId: customer.id };
  });
}

/** Opt out of marketing with the link in a message. Idempotent. */
export async function optOutByToken(token: string, now = Date.now()): Promise<{ restaurantName: string }> {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) throw new StoreError(404, "This link is not valid.");
  const root = await rootDb();
  const [customer] = await root.select().from(s.customers).where(eq(s.customers.optOutToken, token));
  if (!customer) throw new StoreError(404, "This link is not valid.");
  const { restaurantId } = customer;
  return withTenant({ restaurantId }, async () => {
    const db = await getDb();
    if ((await consentState(db, customer.id)).marketing) {
      await recordConsent(db, { restaurantId, customerId: customer.id, purpose: "marketing", granted: false, channel: "unsubscribe_link", now });
    }
    return { restaurantName: (await loadRestaurant(db, restaurantId)).name };
  });
}

/** Staff record a withdrawal, e.g. the guest replied STOP on WhatsApp or asked in person. */
export async function withdrawConsent(
  restaurantId: string,
  customerId: string,
  purpose: ConsentPurpose,
  channel: ConsentChannel,
  now = Date.now(),
): Promise<void> {
  const db = await getDb();
  const [customer] = await db
    .select({ id: s.customers.id })
    .from(s.customers)
    .where(and(eq(s.customers.id, customerId), eq(s.customers.restaurantId, restaurantId)));
  if (!customer) throw new StoreError(404, "Unknown customer");
  if ((await consentState(db, customerId))[purpose]) {
    await recordConsent(db, { restaurantId, customerId, purpose, granted: false, channel, now });
  }
}

// Paid visit: stamps, coupon redemption, bill message ----------------------------------------------------

/** Run once a visit's bill is fully paid (and again when a phone is added afterwards). Idempotent. */
export async function onVisitPaid(tx: Tx, restaurantId: string, sessionId: string, bill: Bill, now: number): Promise<void> {
  await tx
    .update(s.coupons)
    .set({ redeemedAt: toDate(now) })
    .where(and(eq(s.coupons.restaurantId, restaurantId), eq(s.coupons.redeemedSessionId, sessionId), isNull(s.coupons.redeemedAt)));

  const links = await tx
    .select({ customer: s.customers })
    .from(s.customerVisits)
    .innerJoin(s.customers, eq(s.customers.id, s.customerVisits.customerId))
    .where(and(eq(s.customerVisits.sessionId, sessionId), eq(s.customerVisits.restaurantId, restaurantId)));
  if (links.length === 0) return;
  const restaurant = await loadRestaurant(tx, restaurantId);
  const loyalty = await featureOn(tx, "loyalty", now);

  for (const { customer } of links) {
    if (!loyalty) continue;
    const earned = await tx
      .insert(s.loyaltyLedger)
      .values({ id: newId("loy"), restaurantId, customerId: customer.id, sessionId, delta: 1, reason: "earn", createdAt: toDate(now) })
      .onConflictDoNothing()
      .returning({ id: s.loyaltyLedger.id });
    if (earned.length === 0) continue; // already handled for this visit

    const earnRows = await tx
      .select({ delta: s.loyaltyLedger.delta })
      .from(s.loyaltyLedger)
      .where(and(eq(s.loyaltyLedger.customerId, customer.id), eq(s.loyaltyLedger.reason, "earn")));
    const totalEarned = earnRows.reduce((sum, r) => sum + r.delta, 0);
    if (completesCard(totalEarned)) {
      await issueCoupon(tx, {
        restaurantId,
        prefix: codePrefix(restaurant.name),
        kind: STAMP_REWARD.kind,
        value: STAMP_REWARD.value,
        label: STAMP_REWARD.label,
        minBill: 0,
        source: "loyalty",
        customerId: customer.id,
        wonSessionId: sessionId,
        now,
      });
      await tx.insert(s.loyaltyLedger).values({
        id: newId("loy"),
        restaurantId,
        customerId: customer.id,
        sessionId,
        delta: -STAMPS_PER_CARD,
        reason: "reward",
        createdAt: toDate(now),
      });
    }

    // No WhatsApp provider is connected, so only the demo writes (simulated) bill messages.
    if (restaurant.isDemo && (await consentState(tx, customer.id)).service) {
      await messaging().send(tx, {
        restaurantId,
        toPhone: customer.phone,
        customerId: customer.id,
        category: "utility",
        body: `Thanks for visiting ${restaurant.name}. Your bill: ${formatINR(bill.summary.total)} paid. Stamps: ${stampsOnCard(totalEarned)}/${STAMPS_PER_CARD}.`,
        at: now,
      });
    }
  }
}

// Coupons at the table -----------------------------------------------------------------------------------

/** Attach a coupon code to the visit. The bill applies it when it is (re)prepared. */
export async function applyCoupon(tableId: string, sessionId: string, codeInput: string, now = Date.now()) {
  const code = codeInput.trim().toUpperCase();
  if (!/^[A-Z]{1,3}-[A-Z0-9]{6}$/.test(code)) throw new StoreError(400, "That code does not look right.");
  const db = await getDb();
  return db.transaction(async (tx) => {
    const table = await loadTable(tx, tableId);
    const rid = table.restaurantId;
    const [sessionRow] = await tx
      .select()
      .from(s.tableSessions)
      .where(and(eq(s.tableSessions.id, sessionId), eq(s.tableSessions.tableId, table.id)))
      .for("update");
    if (!sessionRow) throw new StoreError(404, "This table visit has ended. Scan the QR code again.");
    if (sessionRow.closedAt) throw new StoreError(409, "This table visit is already closed.");
    if (sessionRow.couponId) throw new StoreError(409, "A coupon is already applied to this visit.");
    const [row] = await tx
      .select()
      .from(s.coupons)
      .where(and(eq(s.coupons.restaurantId, rid), eq(s.coupons.code, code)))
      .for("update");
    if (!row) throw new StoreError(404, "We could not find that code.");
    // The subtotal comes from the visit's orders on the server, never from the guest.
    const orders = await loadOrders(tx, rid, { sessionIds: [sessionId] });
    const { subtotal } = computeBill(orders, { taxPercent: 0, tipPercent: 0 });
    const check = checkCoupon(toCoupon(row), { sessionId, subtotal, now });
    if (!check.ok) throw new StoreError(409, check.reason);
    await tx.update(s.coupons).set({ redeemedSessionId: sessionId }).where(eq(s.coupons.id, row.id));
    await tx.update(s.tableSessions).set({ couponId: row.id }).where(eq(s.tableSessions.id, sessionId));
    return { code: row.code, label: row.label };
  });
}

/** The coupon attached to a visit, if any, as a bill discount. Detaches it when it no longer applies. */
export async function visitDiscount(
  tx: Tx,
  restaurantId: string,
  sessionId: string,
  subtotal: number,
  now: number,
): Promise<{ amount: (subtotal: number) => number; label: string } | undefined> {
  const [sessionRow] = await tx.select().from(s.tableSessions).where(eq(s.tableSessions.id, sessionId));
  if (!sessionRow?.couponId) return undefined;
  const [row] = await tx
    .select()
    .from(s.coupons)
    .where(and(eq(s.coupons.id, sessionRow.couponId), eq(s.coupons.restaurantId, restaurantId)));
  const check = row ? checkCoupon(toCoupon(row), { sessionId, subtotal, now }) : undefined;
  if (!row || !check?.ok) {
    if (row) await tx.update(s.coupons).set({ redeemedSessionId: null }).where(eq(s.coupons.id, row.id));
    await tx.update(s.tableSessions).set({ couponId: null }).where(eq(s.tableSessions.id, sessionId));
    return undefined;
  }
  const discount = check.discount;
  return { amount: () => discount, label: `${row.label} (${row.code})` };
}

/** When staff close a visit without payment: a coupon that covered everything is used up, any other can be used again. */
export async function settleCoupon(tx: Tx, restaurantId: string, sessionId: string, isUsed: boolean, now: number): Promise<void> {
  await tx
    .update(s.coupons)
    .set(isUsed ? { redeemedAt: toDate(now) } : { redeemedSessionId: null })
    .where(and(eq(s.coupons.restaurantId, restaurantId), eq(s.coupons.redeemedSessionId, sessionId), isNull(s.coupons.redeemedAt)));
}

// Spin the wheel ----------------------------------------------------------------------------------------

export async function spinForVisit(tableId: string, sessionId: string, now = Date.now(), random: () => number = rand) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const table = await loadTable(tx, tableId);
    const rid = table.restaurantId;
    const [sessionRow] = await tx
      .select()
      .from(s.tableSessions)
      .where(and(eq(s.tableSessions.id, sessionId), eq(s.tableSessions.tableId, table.id)))
      .for("update");
    if (!sessionRow) throw new StoreError(404, "This table visit has ended. Scan the QR code again.");
    const bills = await loadBills(tx, rid, { sessionIds: [sessionId] });
    if (!bills[0] || !isFullyPaid(bills[0])) throw new StoreError(409, "The wheel opens after the bill is paid.");
    const [played] = await tx.select().from(s.gamePlays).where(eq(s.gamePlays.sessionId, sessionId));
    if (played) throw new StoreError(409, "You have already spun the wheel for this visit.");
    if (!(await featureOn(tx, "loyalty", now))) throw new StoreError(403, "Rewards are not running at this restaurant.");

    const prize = spinWheel(random);
    const restaurant = await loadRestaurant(tx, rid);
    const [link] = await tx
      .select({ customerId: s.customerVisits.customerId })
      .from(s.customerVisits)
      .where(eq(s.customerVisits.sessionId, sessionId))
      .orderBy(asc(s.customerVisits.linkedAt))
      .limit(1);
    const coupon = await issueCoupon(tx, {
      restaurantId: rid,
      prefix: codePrefix(restaurant.name),
      kind: prize.kind,
      value: prize.value,
      label: prize.label,
      minBill: prize.minBill,
      maxDiscount: prize.maxDiscount,
      source: "game",
      customerId: link?.customerId,
      wonSessionId: sessionId,
      now,
    });
    await tx.insert(s.gamePlays).values({
      id: newId("gam"),
      restaurantId: rid,
      sessionId,
      customerId: link?.customerId ?? null,
      prizeId: prize.id,
      couponId: coupon.id,
      playedAt: toDate(now),
    });
    return { prizeId: prize.id, label: prize.label, code: coupon.code, minBill: prize.minBill, validTo: toMs(coupon.validTo) };
  });
}

// Guest-facing growth state ----------------------------------------------------------------------------

export interface GuestGrowth {
  customer?: { phoneMasked: string; consent: Record<ConsentPurpose, boolean>; stamps: number };
  coupon?: { code: string; label: string };
  spin?: { label: string; code: string; minBill: number; validTo: number };
  /** The reward for a stamp card completed on this visit. Later visits do not show it: a phone number is no proof. */
  reward?: { label: string; code: string; validTo: number };
  /** Stamps and the wheel are part of the restaurant's plan. */
  loyalty: boolean;
  prizes: { id: string; label: string }[];
  stampsPerCard: number;
  googleReviewUrl?: string;
}

export async function guestGrowth(db: DbOrTx, restaurantId: string, sessionId: string, now: number): Promise<GuestGrowth> {
  const [links, sessionRows, play, restaurant] = await Promise.all([
    db
      .select({ customer: s.customers })
      .from(s.customerVisits)
      .innerJoin(s.customers, eq(s.customers.id, s.customerVisits.customerId))
      .where(and(eq(s.customerVisits.sessionId, sessionId), eq(s.customerVisits.restaurantId, restaurantId)))
      .orderBy(desc(s.customerVisits.linkedAt))
      .limit(1),
    db.select().from(s.tableSessions).where(eq(s.tableSessions.id, sessionId)),
    db
      .select({ coupon: s.coupons })
      .from(s.gamePlays)
      .innerJoin(s.coupons, eq(s.coupons.id, s.gamePlays.couponId))
      .where(eq(s.gamePlays.sessionId, sessionId)),
    loadRestaurant(db, restaurantId),
  ]);
  let customer: GuestGrowth["customer"];
  if (links[0]) {
    const c = links[0].customer;
    const ledger = await db.select({ delta: s.loyaltyLedger.delta, reason: s.loyaltyLedger.reason }).from(s.loyaltyLedger).where(eq(s.loyaltyLedger.customerId, c.id));
    const earned = ledger.filter((l) => l.reason === "earn").reduce((sum, l) => sum + l.delta, 0);
    customer = { phoneMasked: maskPhone(c.phone), consent: await consentState(db, c.id), stamps: stampsOnCard(earned) };
  }
  let coupon: GuestGrowth["coupon"];
  if (sessionRows[0]?.couponId) {
    const [row] = await db.select().from(s.coupons).where(eq(s.coupons.id, sessionRows[0].couponId));
    if (row) coupon = { code: row.code, label: row.label };
  }
  const won = play[0]?.coupon;
  const [reward] = await db
    .select()
    .from(s.coupons)
    .where(and(eq(s.coupons.restaurantId, restaurantId), eq(s.coupons.wonSessionId, sessionId), eq(s.coupons.source, "loyalty")));
  return {
    customer,
    coupon,
    reward: reward ? { label: reward.label, code: reward.code, validTo: toMs(reward.validTo) } : undefined,
    spin: won ? { label: won.label, code: won.code, minBill: won.minBill, validTo: toMs(won.validTo) } : undefined,
    loyalty: await featureOn(db, "loyalty", now),
    prizes: WHEEL_PRIZES.map((p) => ({ id: p.id, label: p.label })),
    stampsPerCard: STAMPS_PER_CARD,
    googleReviewUrl: restaurant.googleReviewUrl,
  };
}
