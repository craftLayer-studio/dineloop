/**
 * The owner's side of growth: customer list, WhatsApp campaigns (simulated adapter, marketing-consented customers
 * only), review alerts, the review link and loyalty numbers. What guests do at the table is in `growth.ts`.
 */
import { and, desc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import {
  audienceMatches,
  CAMPAIGN_TEMPLATES,
  currentConsent,
  customerStats,
  formatINR,
  isFullyPaid,
  isValidHttpsUrl,
  maskPhone,
  prizeChances,
  OPT_OUT_FOOTER,
  renderTemplate,
  repeatRate,
  segmentOf,
  splitEvenly,
  STAMP_REWARD,
  stampsOnCard,
  STAMPS_PER_CARD,
  startOfDay,
  type CampaignAudience,
  type CampaignTemplate,
  type ConsentPurpose,
  type CouponKind,
  type CouponSource,
  type CustomerStats,
  type Segment,
} from "@/domain";
import { getDb, schema as s } from "../db/client";
import { messaging } from "../messaging";
import { StoreError } from "./errors";
import { codePrefix, issueCoupon } from "./growth";
import { requireFeature } from "./organizations";
import { loadBills, loadRestaurant, newId, toDate, toMs, toSession } from "./repo";

// CRM ---------------------------------------------------------------------------------------------------

export interface CustomerRow {
  id: string;
  name?: string;
  phone: string;
  createdAt: number;
  stats: CustomerStats;
  segment: Segment;
  consent: Record<ConsentPurpose, boolean>;
  stamps: number;
  openCoupons: number;
  optOutToken: string;
}

export async function listCustomers(restaurantId: string, now = Date.now()): Promise<CustomerRow[]> {
  const db = await getDb();
  const [customers, visits, consents, ledger, open] = await Promise.all([
    db.select().from(s.customers).where(eq(s.customers.restaurantId, restaurantId)).orderBy(desc(s.customers.createdAt)),
    db.select().from(s.customerVisits).where(eq(s.customerVisits.restaurantId, restaurantId)),
    db.select().from(s.consentRecords).where(eq(s.consentRecords.restaurantId, restaurantId)),
    db.select().from(s.loyaltyLedger).where(eq(s.loyaltyLedger.restaurantId, restaurantId)),
    db
      .select({ customerId: s.coupons.customerId, validTo: s.coupons.validTo })
      .from(s.coupons)
      .where(and(eq(s.coupons.restaurantId, restaurantId), isNull(s.coupons.redeemedSessionId), isNotNull(s.coupons.customerId))),
  ]);
  const sessionIds = [...new Set(visits.map((v) => v.sessionId))];
  const bills = (await loadBills(db, restaurantId, { sessionIds })).filter(isFullyPaid);
  const sessions = sessionIds.length
    ? (await db.select().from(s.tableSessions).where(inArray(s.tableSessions.id, sessionIds))).map(toSession)
    : [];
  // Each paid visit's total is split evenly between the customers linked to it.
  const spendBy = new Map<string, { at: number; spend: number }[]>();
  for (const bill of bills) {
    const linked = visits.filter((v) => v.sessionId === bill.sessionId).map((v) => v.customerId).sort();
    const shares = splitEvenly(bill.summary.total, Math.min(Math.max(linked.length, 1), 20));
    const at = sessions.find((x) => x.id === bill.sessionId)?.closedAt ?? bill.createdAt;
    linked.forEach((cid, i) => spendBy.set(cid, [...(spendBy.get(cid) ?? []), { at, spend: shares[i] ?? 0 }]));
  }
  return customers.map((c) => {
    const stats = customerStats(spendBy.get(c.id) ?? []);
    const earned = ledger.filter((l) => l.customerId === c.id && l.reason === "earn").reduce((sum, l) => sum + l.delta, 0);
    return {
      id: c.id,
      name: c.name ?? undefined,
      phone: c.phone,
      createdAt: toMs(c.createdAt),
      stats,
      segment: segmentOf(stats, now),
      consent: currentConsent(
        consents.filter((r) => r.customerId === c.id).map((r) => ({ purpose: r.purpose, granted: r.granted, at: toMs(r.createdAt) })),
      ),
      stamps: stampsOnCard(earned),
      openCoupons: open.filter((o) => o.customerId === c.id && toMs(o.validTo) >= now).length,
      optOutToken: c.optOutToken,
    };
  });
}

// Campaigns ---------------------------------------------------------------------------------------------

export interface CampaignInput {
  template: CampaignTemplate;
  audience: CampaignAudience;
  offerKind: CouponKind;
  /** Percent (5-50) or paise (₹20 to ₹1,000). */
  offerValue: number;
  detail?: string;
}

function validateCampaign(input: CampaignInput) {
  if (!(input.template in CAMPAIGN_TEMPLATES)) throw new StoreError(400, "Pick a template");
  if (!["all", "new", "regular", "lapsed"].includes(input.audience)) throw new StoreError(400, "Pick an audience");
  if (input.offerKind === "percent" && (!Number.isInteger(input.offerValue) || input.offerValue < 5 || input.offerValue > 50)) {
    throw new StoreError(400, "Percent offers must be 5 to 50");
  }
  if (input.offerKind === "flat" && (!Number.isInteger(input.offerValue) || input.offerValue < 2000 || input.offerValue > 100000)) {
    throw new StoreError(400, "Flat offers must be ₹20 to ₹1,000");
  }
  if ((input.detail ?? "").length > 120) throw new StoreError(400, "Detail must be at most 120 characters");
}

/**
 * Send a campaign through the messaging adapter. Only customers whose latest marketing consent is "granted"
 * and who match the audience receive it; each gets a personal coupon so redemptions can be counted.
 */
export async function sendCampaign(
  restaurantId: string,
  staffId: string,
  input: CampaignInput,
  appUrl: string,
  now = Date.now(),
): Promise<{ campaignId: string; recipients: number; skipped: number }> {
  validateCampaign(input);
  const customers = await listCustomers(restaurantId, now);
  const db = await getDb();
  return db.transaction(async (tx) => {
    await requireFeature(tx, "campaigns", now, "Campaigns");
    const restaurant = await loadRestaurant(tx, restaurantId);
    if (!restaurant.isDemo) {
      throw new StoreError(503, "WhatsApp is not connected yet, so nothing was sent. Your customer list and consent records are saved.");
    }
    const template = CAMPAIGN_TEMPLATES[input.template];
    const inAudience = customers.filter((c) => audienceMatches(input.audience, c.segment));
    const recipients = inAudience.filter((c) => c.consent.marketing);
    const campaignId = newId("cmp");
    const offer = input.offerKind === "percent" ? `${input.offerValue}% off` : `${formatINR(input.offerValue)} off`;
    await tx.insert(s.campaigns).values({
      id: campaignId,
      restaurantId,
      name: template.label,
      template: input.template,
      audience: input.audience,
      offerKind: input.offerKind,
      offerValue: input.offerValue,
      detail: input.detail?.trim() || null,
      recipients: recipients.length,
      skipped: inAudience.length - recipients.length,
      createdBy: staffId,
      createdAt: toDate(now),
    });
    for (const c of recipients) {
      const coupon = await issueCoupon(tx, {
        restaurantId,
        prefix: codePrefix(restaurant.name),
        kind: input.offerKind,
        value: input.offerValue,
        label: `${template.label}: ${offer}`,
        minBill: 0,
        maxDiscount: input.offerKind === "percent" ? 50000 : undefined,
        source: "campaign",
        customerId: c.id,
        campaignId,
        now,
      });
      const body =
        renderTemplate(template.body, {
          name: c.name?.split(" ")[0] ?? "there",
          restaurant: restaurant.name,
          offer,
          code: coupon.code,
          detail: input.detail?.trim() || "something special",
        }) +
        " " +
        renderTemplate(OPT_OUT_FOOTER, { optout: `${appUrl}/u/${c.optOutToken}` });
      await messaging().send(tx, { restaurantId, toPhone: c.phone, customerId: c.id, campaignId, category: "marketing", body, at: now });
    }
    return { campaignId, recipients: recipients.length, skipped: inAudience.length - recipients.length };
  });
}

export interface CampaignResult {
  id: string;
  name: string;
  audience: string;
  createdAt: number;
  recipients: number;
  skipped: number;
  redeemed: number;
  /** Total of paid bills where a campaign coupon was used. */
  revenue: number;
}

export async function campaignResults(restaurantId: string): Promise<CampaignResult[]> {
  const db = await getDb();
  const rows = await db.select().from(s.campaigns).where(eq(s.campaigns.restaurantId, restaurantId)).orderBy(desc(s.campaigns.createdAt));
  if (rows.length === 0) return [];
  const used = await db
    .select({ campaignId: s.coupons.campaignId, sessionId: s.coupons.redeemedSessionId })
    .from(s.coupons)
    .where(and(eq(s.coupons.restaurantId, restaurantId), inArray(s.coupons.campaignId, rows.map((r) => r.id)), isNotNull(s.coupons.redeemedAt)));
  const bills = await loadBills(db, restaurantId, { sessionIds: used.map((u) => u.sessionId!).filter(Boolean) });
  return rows.map((r) => {
    const mine = used.filter((u) => u.campaignId === r.id);
    return {
      id: r.id,
      name: r.name,
      audience: r.audience,
      createdAt: toMs(r.createdAt),
      recipients: r.recipients,
      skipped: r.skipped,
      redeemed: mine.length,
      revenue: mine.reduce((sum, u) => sum + (bills.find((b) => b.sessionId === u.sessionId)?.summary.total ?? 0), 0),
    };
  });
}

export async function listOutbox(restaurantId: string, limit = 50) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(s.outbox)
    .where(eq(s.outbox.restaurantId, restaurantId))
    .orderBy(desc(s.outbox.createdAt), desc(s.outbox.id))
    .limit(limit);
  return rows.map((r) => ({
    id: r.id,
    category: r.category,
    to: maskPhone(r.toPhone),
    body: r.body,
    status: r.status,
    adapter: r.adapter,
    at: toMs(r.createdAt),
  }));
}

// Review alerts and settings ------------------------------------------------------------------------------

export async function listAlerts(restaurantId: string) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(s.ownerAlerts)
    .where(and(eq(s.ownerAlerts.restaurantId, restaurantId), isNull(s.ownerAlerts.resolvedAt)))
    .orderBy(desc(s.ownerAlerts.createdAt));
  return rows.map((r) => ({ id: r.id, kind: r.kind, message: r.message, at: toMs(r.createdAt) }));
}

export async function resolveAlert(restaurantId: string, alertId: string, staffId: string, now = Date.now()) {
  const db = await getDb();
  const res = await db
    .update(s.ownerAlerts)
    .set({ resolvedAt: toDate(now), resolvedBy: staffId })
    .where(and(eq(s.ownerAlerts.id, alertId), eq(s.ownerAlerts.restaurantId, restaurantId)))
    .returning({ id: s.ownerAlerts.id });
  if (res.length === 0) throw new StoreError(404, "Unknown alert");
}

export async function updateSettings(restaurantId: string, input: { googleReviewUrl?: string | null }) {
  const url = input.googleReviewUrl?.trim() || null;
  if (url && !isValidHttpsUrl(url)) throw new StoreError(400, "The review link must be an https:// address.");
  const db = await getDb();
  await db.update(s.restaurants).set({ googleReviewUrl: url }).where(eq(s.restaurants.id, restaurantId));
}

/** Owner dashboard card: customers, consent, repeat rate and campaign results. */
export async function growthSummary(restaurantId: string, now = Date.now()) {
  const [customers, campaigns, alerts] = await Promise.all([
    listCustomers(restaurantId, now),
    campaignResults(restaurantId),
    listAlerts(restaurantId),
  ]);
  const since = startOfDay(now);
  const bySegment = { new: 0, regular: 0, lapsed: 0 } as Record<Segment, number>;
  for (const c of customers) bySegment[c.segment] += 1;
  return {
    customers: customers.length,
    capturedToday: customers.filter((c) => c.createdAt >= since).length,
    marketingOptIns: customers.filter((c) => c.consent.marketing).length,
    repeatRate: repeatRate(customers.map((c) => c.stats)),
    bySegment,
    campaigns: campaigns.slice(0, 5),
    campaignRevenue: campaigns.reduce((sum, c) => sum + c.revenue, 0),
    campaignRedemptions: campaigns.reduce((sum, c) => sum + c.redeemed, 0),
    openAlerts: alerts,
  };
}

export type GrowthSummary = Awaited<ReturnType<typeof growthSummary>>;

// Loyalty and games (owner) ---------------------------------------------------------------------------

export interface LoyaltySummary {
  stampsPerCard: number;
  stampReward: string;
  wheel: { id: string; label: string; percent: number; won: number }[];
  spins: number;
  spinsToday: number;
  bySource: Record<CouponSource, { issued: number; redeemed: number; open: number }>;
  stampsEarned: number;
  rewardsIssued: number;
  topHolders: { name: string; phoneMasked: string; stamps: number; visits: number }[];
  now: number;
}

/** How the stamp card and the wheel are doing: coupons by source, spins, and who is close to a reward. */
export async function loyaltySummary(restaurantId: string, now = Date.now()): Promise<LoyaltySummary> {
  const db = await getDb();
  const [plays, couponRows, ledger, people] = await Promise.all([
    db.select({ prizeId: s.gamePlays.prizeId, playedAt: s.gamePlays.playedAt }).from(s.gamePlays).where(eq(s.gamePlays.restaurantId, restaurantId)),
    db
      .select({ source: s.coupons.source, redeemedAt: s.coupons.redeemedAt, validTo: s.coupons.validTo })
      .from(s.coupons)
      .where(eq(s.coupons.restaurantId, restaurantId)),
    db
      .select({ customerId: s.loyaltyLedger.customerId, delta: s.loyaltyLedger.delta, reason: s.loyaltyLedger.reason })
      .from(s.loyaltyLedger)
      .where(eq(s.loyaltyLedger.restaurantId, restaurantId)),
    db.select({ id: s.customers.id, name: s.customers.name, phone: s.customers.phone }).from(s.customers).where(eq(s.customers.restaurantId, restaurantId)),
  ]);
  const dayStart = startOfDay(now);
  const bySource: LoyaltySummary["bySource"] = {
    game: { issued: 0, redeemed: 0, open: 0 },
    loyalty: { issued: 0, redeemed: 0, open: 0 },
    campaign: { issued: 0, redeemed: 0, open: 0 },
  };
  for (const c of couponRows) {
    const b = bySource[c.source];
    b.issued += 1;
    if (c.redeemedAt) b.redeemed += 1;
    else if (toMs(c.validTo) >= now) b.open += 1;
  }
  const earned = new Map<string, number>();
  let stampsEarned = 0;
  let rewardsIssued = 0;
  for (const l of ledger) {
    if (l.reason === "earn") {
      stampsEarned += l.delta;
      earned.set(l.customerId, (earned.get(l.customerId) ?? 0) + l.delta);
    } else rewardsIssued += 1;
  }
  const topHolders = people
    .map((p) => ({ name: p.name ?? "Guest", phoneMasked: maskPhone(p.phone), stamps: stampsOnCard(earned.get(p.id) ?? 0), visits: earned.get(p.id) ?? 0 }))
    .filter((p) => p.visits > 0)
    .sort((a, b) => b.stamps - a.stamps || b.visits - a.visits)
    .slice(0, 8);
  const wonBy = new Map<string, number>();
  for (const p of plays) wonBy.set(p.prizeId, (wonBy.get(p.prizeId) ?? 0) + 1);
  return {
    stampsPerCard: STAMPS_PER_CARD,
    stampReward: STAMP_REWARD.label,
    wheel: prizeChances().map((c) => ({ ...c, won: wonBy.get(c.id) ?? 0 })),
    spins: plays.length,
    spinsToday: plays.filter((p) => toMs(p.playedAt) >= dayStart).length,
    bySource,
    stampsEarned,
    rewardsIssued,
    topHolders,
    now,
  };
}
