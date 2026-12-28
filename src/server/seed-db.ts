/**
 * Writes the demo restaurant into the database: restaurant, tables with random QR tokens, menu, and a few
 * visits in progress so the staff, kitchen and owner screens have something to show.
 */
import { eq, inArray, max, sql } from "drizzle-orm";
import {
  buildOrderItems,
  CAMPAIGN_TEMPLATES,
  CONSENT_NOTICE_VERSION,
  COUPON_VALID_DAYS,
  computeBill,
  createBill,
  createOrder,
  payPart,
  startOfDay,
  transitionOrder,
  type Cart,
  type Menu,
  type Order,
  type OrderStatus,
  type PaymentMethod,
} from "@/domain";
import { schema as s, type Db, type DbOrTx } from "./db/client";
import { insertMenuItem, insertOrder, insertPayment, newId, newToken, saveBill, toDate } from "./store/repo";
import {
  DEMO_BRAND_ID,
  DEMO_CUSTOMERS,
  DEMO_GOOGLE_REVIEW_URL,
  DEMO_MENU,
  DEMO_ORGANIZATION_ID,
  DEMO_RESTAURANT,
  DEMO_STAFF,
  DEMO_TABLES,
} from "./seed";
import {
  DEMO_CAFETERIA,
  DEMO_CAFETERIA_GROUPS,
  DEMO_CAFETERIA_MEMBERS,
  DEMO_CAFETERIA_OUTLETS,
} from "./cafeteria-seed";

const MIN = 60_000;

/**
 * Remove the demo restaurant, its organization and the demo campus, and nothing else. Real organizations share
 * these tables, so there is no "delete everything" helper on purpose.
 */
export async function wipeDemo(db: DbOrTx): Promise<void> {
  const site = DEMO_CAFETERIA.id;
  const rid = DEMO_RESTAURANT.id;
  // Children that do not cascade from their parent go first.
  await db.delete(s.subsidyLedger).where(eq(s.subsidyLedger.siteId, site));
  await db.delete(s.cafeteriaOrders).where(eq(s.cafeteriaOrders.siteId, site));
  await db.delete(s.cafeteriaMembers).where(eq(s.cafeteriaMembers.siteId, site));
  await db.delete(s.cafeteriaSites).where(eq(s.cafeteriaSites.id, site));
  await db.delete(s.menuItems).where(eq(s.menuItems.restaurantId, rid));
  await db.delete(s.restaurants).where(eq(s.restaurants.id, rid));
  await db.delete(s.organizations).where(eq(s.organizations.id, DEMO_ORGANIZATION_ID));
  await db.delete(s.otpChallenges).where(inArray(s.otpChallenges.phone, DEMO_STAFF.map((u) => u.phone)));
}

/** QR codes of the demo by table or counter id. A reset keeps them, so a printed demo code goes on working. */
export type DemoCodes = ReadonlyMap<string, string>;

export async function demoCodes(db: DbOrTx): Promise<DemoCodes> {
  const tables = await db.select({ id: s.tables.id, code: s.tables.qrToken }).from(s.tables).where(eq(s.tables.restaurantId, DEMO_RESTAURANT.id));
  const counters = await db
    .select({ id: s.cafeteriaOutlets.id, code: s.cafeteriaOutlets.qrToken })
    .from(s.cafeteriaOutlets)
    .where(eq(s.cafeteriaOutlets.siteId, DEMO_CAFETERIA.id));
  return new Map([...tables, ...counters].map((r) => [r.id, r.code]));
}

/** When someone last sat down, ordered or called in the demo restaurant or campus; undefined without a demo. */
export async function lastDemoActivityAt(db: DbOrTx): Promise<number | undefined> {
  const rid = DEMO_RESTAURANT.id;
  // One after the other: inside a transaction they share a connection.
  const [visit] = await db.select({ at: max(s.tableSessions.openedAt) }).from(s.tableSessions).where(eq(s.tableSessions.restaurantId, rid));
  const [order] = await db.select({ at: max(s.orders.createdAt) }).from(s.orders).where(eq(s.orders.restaurantId, rid));
  const [call] = await db.select({ at: max(s.serviceRequests.createdAt) }).from(s.serviceRequests).where(eq(s.serviceRequests.restaurantId, rid));
  const [campus] = await db.select({ at: max(s.cafeteriaOrders.createdAt) }).from(s.cafeteriaOrders).where(eq(s.cafeteriaOrders.siteId, DEMO_CAFETERIA.id));
  const times = [visit, order, call, campus].flatMap((row) => (row?.at ? [row.at.getTime()] : []));
  return times.length > 0 ? Math.max(...times) : undefined;
}

/** The organization that owns the demo restaurant and campus. Always on Pro so every screen can be shown. */
async function ensureDemoOrganization(db: DbOrTx): Promise<void> {
  const id = DEMO_ORGANIZATION_ID;
  await db.insert(s.organizations).values({ id, name: DEMO_RESTAURANT.name, isDemo: true }).onConflictDoNothing();
  await db.insert(s.brands).values({ id: DEMO_BRAND_ID, organizationId: id, name: DEMO_RESTAURANT.name }).onConflictDoNothing();
  await db
    .insert(s.subscriptions)
    .values({ id: `sub-${id}`, organizationId: id, plan: "pro", status: "active" })
    .onConflictDoNothing();
}

export async function seedIfEmpty(db: Db, now = Date.now()): Promise<boolean> {
  const [restaurants] = await db.select({ n: sql<number>`count(*)::int` }).from(s.restaurants);
  const [sites] = await db.select({ n: sql<number>`count(*)::int` }).from(s.cafeteriaSites);
  const needRestaurant = (restaurants?.n ?? 0) === 0;
  const needCafeteria = (sites?.n ?? 0) === 0;
  if (!needRestaurant && !needCafeteria) return false;
  await db.transaction(async (tx) => {
    if (needCafeteria) await seedCafeteria(tx);
    if (needRestaurant) await seedRestaurantDemo(tx, now);
  });
  console.info("[db] Seeded the demo restaurant and cafeteria.");
  return true;
}

export async function seedCafeteria(db: DbOrTx, codes: DemoCodes = new Map()): Promise<void> {
  const site = DEMO_CAFETERIA;
  await ensureDemoOrganization(db);
  await db.insert(s.cafeteriaSites).values({
    id: site.id,
    organizationId: DEMO_ORGANIZATION_ID,
    name: site.name,
    city: site.city,
    isDemo: site.isDemo,
  });
  await db.insert(s.entitlementGroups).values(
    DEMO_CAFETERIA_GROUPS.map((g) => ({
      id: g.id,
      siteId: site.id,
      name: g.name,
      kind: g.kind,
      percentCovered: g.percentCovered,
      dailyCapPaise: g.dailyCapPaise,
    })),
  );
  await db.insert(s.cafeteriaMembers).values(
    DEMO_CAFETERIA_MEMBERS.map((m) => ({
      id: m.id,
      siteId: site.id,
      employeeCode: m.employeeCode,
      displayName: m.displayName,
      groupId: m.groupId,
      active: true,
    })),
  );
  for (const [i, outlet] of DEMO_CAFETERIA_OUTLETS.entries()) {
    await db.insert(s.cafeteriaOutlets).values({
      id: outlet.id,
      siteId: site.id,
      name: outlet.name,
      vendorName: outlet.vendorName,
      qrToken: codes.get(outlet.id) ?? newToken(),
      active: true,
      sortOrder: i,
    });
    await db.insert(s.cafeteriaMenuItems).values(
      outlet.items.map((item, sortOrder) => ({
        id: item.id,
        siteId: site.id,
        outletId: outlet.id,
        name: item.name,
        pricePaise: item.pricePaise,
        veg: item.veg,
        available: true,
        sortOrder,
      })),
    );
  }
}

/** Insert a restaurant's menu. */
export async function insertMenu(db: DbOrTx, restaurantId: string, menu: Menu): Promise<void> {
  await db
    .insert(s.menuCategories)
    .values(menu.categories.map((c) => ({ id: c.id, restaurantId, name: c.name, sortOrder: c.sortOrder })));
  for (const [i, item] of menu.items.entries()) await insertMenuItem(db, restaurantId, item, i);
}

export async function seedDemo(db: DbOrTx, now = Date.now(), codes: DemoCodes = new Map()): Promise<void> {
  await seedCafeteria(db, codes);
  await seedRestaurantDemo(db, now, codes);
}

/** Insert the demo restaurant, tables, menu, staff and in-progress visits. */
async function seedRestaurantDemo(db: DbOrTx, now = Date.now(), codes: DemoCodes = new Map()): Promise<void> {
  const r = DEMO_RESTAURANT;
  await ensureDemoOrganization(db);
  await db.insert(s.restaurants).values({
    id: r.id,
    organizationId: DEMO_ORGANIZATION_ID,
    brandId: DEMO_BRAND_ID,
    name: r.name,
    slug: r.id,
    city: r.city,
    taxPercent: r.taxPercent,
    upiVpa: r.upiVpa,
    isDemo: r.isDemo,
    // Placeholder: the owner sets the real Google review link on the Settings screen.
    googleReviewUrl: DEMO_GOOGLE_REVIEW_URL,
  });
  await db.insert(s.tables).values(
    DEMO_TABLES.map((t, i) => ({ id: t.id, restaurantId: r.id, label: t.label, seats: t.seats, qrToken: codes.get(t.id) ?? newToken(), sortOrder: i })),
  );
  await insertMenu(db, r.id, DEMO_MENU);
  await db.insert(s.staffUsers).values(DEMO_STAFF.map((u) => ({ ...u, restaurantId: r.id })));

  const dayStart = startOfDay(now);
  const earlier = (minutesAgo: number) => Math.max(dayStart + MIN, now - minutesAgo * MIN);

  const openSession = async (tableId: string, openedAt: number, closedAt?: number) => {
    const id = newId("ses");
    await db.insert(s.tableSessions).values({
      id,
      restaurantId: r.id,
      tableId,
      openedAt: toDate(openedAt),
      closedAt: closedAt === undefined ? null : toDate(closedAt),
    });
    return id;
  };

  const order = async (tableId: string, sessionId: string, cart: Cart, at: number, path: OrderStatus[]) => {
    const built = buildOrderItems(DEMO_MENU, cart);
    if (!built.ok) throw new Error(`Bad seed order: ${built.errors.join(", ")}`);
    let o = createOrder({ id: newId("ord"), restaurantId: r.id, tableId, sessionId, items: built.items, at });
    path.forEach((status, i) => {
      o = transitionOrder(o, status, at + (i + 1) * 2 * MIN);
    });
    await insertOrder(db, o, "system");
    return o;
  };

  await seedCustomers(db, now, order);
  await seedWeek(db, now, order);

  // Two finished meals earlier today, so the owner view has something to show.
  for (const [tableId, minutesAgo, rating] of [
    ["t1", 150, 5],
    ["t3", 95, 4],
  ] as const) {
    const opened = earlier(minutesAgo);
    const sessionId = await openSession(tableId, opened, opened + 50 * MIN);
    const o = await order(
      tableId,
      sessionId,
      [
        { itemId: "paneer-tikka", variantId: "half", qty: 1 },
        { itemId: "dal-makhani", variantId: "full", qty: 1 },
        { itemId: "butter-naan", variantId: "regular", qty: 3 },
      ],
      opened + 3 * MIN,
      ["confirmed", "cooking", "ready", "served"],
    );
    const summary = computeBill([o], { taxPercent: r.taxPercent, tipPercent: 5 });
    let bill = createBill({ id: newId("bill"), sessionId, summary, splitCount: 2, at: opened + 45 * MIN });
    await saveBill(db, r.id, bill);
    const methods: PaymentMethod[] = ["upi", "cash"];
    for (const [i, method] of methods.entries()) {
      bill = payPart(bill, i, method, opened + (46 + i) * MIN);
      await insertPayment(db, r.id, bill, i, method, opened + (46 + i) * MIN);
    }
    await db.insert(s.reviews).values({
      id: newId("rev"),
      restaurantId: r.id,
      sessionId,
      tableId,
      rating,
      createdAt: toDate(opened + 48 * MIN),
    });
  }

  // T2: food cooking.
  const s2 = await openSession("t2", now - 12 * MIN);
  await order(
    "t2",
    s2,
    [
      { itemId: "butter-chicken", variantId: "half", qty: 1 },
      { itemId: "tandoori-roti", variantId: "regular", qty: 2 },
      { itemId: "masala-chai", variantId: "regular", qty: 2 },
    ],
    now - 10 * MIN,
    ["confirmed", "cooking"],
  );

  // T4: eating.
  const s4 = await openSession("t4", now - 40 * MIN);
  await order(
    "t4",
    s4,
    [
      { itemId: "veg-biryani", variantId: "full", qty: 1 },
      { itemId: "fresh-lime-soda", variantId: "regular", qty: 2 },
    ],
    now - 38 * MIN,
    ["confirmed", "cooking", "ready", "served"],
  );

  // T5: just ordered and pressed "call waiter".
  const s5 = await openSession("t5", now - 6 * MIN);
  await order("t5", s5, [{ itemId: "chicken-65", variantId: "full", qty: 1 }], now - 2 * MIN, []);
  await db.insert(s.serviceRequests).values({
    id: newId("req"),
    restaurantId: r.id,
    tableId: "t5",
    sessionId: s5,
    kind: "waiter",
    createdAt: toDate(now - MIN),
  });
}

type SeedOrder = (tableId: string, sessionId: string, cart: Cart, at: number, path: OrderStatus[]) => Promise<Order>;

const DAY = 86_400_000;

const WEEK_CARTS: readonly Cart[] = [
  [
    { itemId: "paneer-tikka", variantId: "full", qty: 1 },
    { itemId: "dal-makhani", variantId: "full", qty: 1 },
    { itemId: "butter-naan", variantId: "regular", qty: 4 },
    { itemId: "gulab-jamun", variantId: "regular", qty: 2 },
  ],
  [
    { itemId: "veg-biryani", variantId: "full", qty: 2 },
    { itemId: "fresh-lime-soda", variantId: "regular", qty: 2 },
  ],
  [
    { itemId: "chicken-65", variantId: "full", qty: 1 },
    { itemId: "butter-chicken", variantId: "full", qty: 1 },
    { itemId: "jeera-rice", variantId: "regular", qty: 1 },
    { itemId: "butter-naan", variantId: "regular", qty: 4 },
  ],
  [
    { itemId: "masala-peanuts", variantId: "regular", qty: 1 },
    { itemId: "masala-chai", variantId: "regular", qty: 2 },
  ],
];

/** Which carts were ordered on each of the last six days, and earlier today: a quiet Monday, a full weekend. */
const WEEK: readonly { daysAgo: number; carts: readonly number[] }[] = [
  { daysAgo: 6, carts: [3, 0, 1] },
  { daysAgo: 5, carts: [0, 2] },
  { daysAgo: 4, carts: [1, 3, 0, 2] },
  { daysAgo: 3, carts: [2, 0, 1, 2] },
  { daysAgo: 2, carts: [0, 2, 1, 2, 0] },
  { daysAgo: 1, carts: [1, 2, 0, 2] },
  { daysAgo: 0, carts: [2, 1] },
];
const WEEK_METHODS: readonly PaymentMethod[] = ["upi", "upi", "cash", "upi", "card"];
const WEEK_RATINGS: readonly number[] = [5, 4, 5, 5, 4];

/** Paid visits by guests who left no number, so the week and the reports of the demo look like a week. */
async function seedWeek(db: DbOrTx, now: number, order: SeedOrder): Promise<void> {
  const r = DEMO_RESTAURANT;
  const today = startOfDay(now);
  const visits = WEEK.flatMap(({ daysAgo, carts }) =>
    carts.map((cart, i) => ({
      cart: WEEK_CARTS[cart],
      // Past days fill the evening from 6 pm; today ends well before now.
      opened: daysAgo === 0 ? Math.max(today + MIN, now - (330 - i * 75) * MIN) : today - daysAgo * DAY + (18 * 60 + i * 45) * MIN,
    })),
  );
  for (const [i, { cart, opened }] of visits.entries()) {
    const sessionId = newId("ses");
    const tableId = DEMO_TABLES[i % DEMO_TABLES.length].id;
    const paidAt = opened + 50 * MIN;
    await db.insert(s.tableSessions).values({ id: sessionId, restaurantId: r.id, tableId, openedAt: toDate(opened), closedAt: toDate(paidAt) });
    const o = await order(tableId, sessionId, cart, opened + 3 * MIN, ["confirmed", "cooking", "ready", "served"]);
    const summary = computeBill([o], { taxPercent: r.taxPercent, tipPercent: i % 3 === 0 ? 10 : 0 });
    const method = WEEK_METHODS[i % WEEK_METHODS.length];
    const bill = createBill({ id: newId("bill"), sessionId, summary, splitCount: 1, at: opened + 45 * MIN });
    await saveBill(db, r.id, bill);
    await insertPayment(db, r.id, payPart(bill, 0, method, paidAt), 0, method, paidAt);
    if (i % 4 === 0) {
      const rating = WEEK_RATINGS[(i / 4) % WEEK_RATINGS.length];
      await db.insert(s.reviews).values({ id: newId("rev"), restaurantId: r.id, sessionId, tableId, rating, createdAt: toDate(paidAt + MIN) });
    }
  }
}

/** Past visits by demo customers, with consent records, stamps, one campaign and one private low-rating alert. */
async function seedCustomers(db: DbOrTx, now: number, order: SeedOrder): Promise<void> {
  const r = DEMO_RESTAURANT;
  const meal: Cart = [
    { itemId: "butter-chicken", variantId: "full", qty: 1 },
    { itemId: "butter-naan", variantId: "regular", qty: 3 },
    { itemId: "fresh-lime-soda", variantId: "regular", qty: 2 },
  ];
  const ids = new Map<string, string>();
  for (const c of DEMO_CUSTOMERS) {
    const id = newId("cus");
    ids.set(c.phone, id);
    const firstAt = now - Math.max(...c.visitsDaysAgo) * DAY - 2 * 3600_000;
    await db.insert(s.customers).values({ id, restaurantId: r.id, phone: c.phone, name: c.name, optOutToken: newToken(), createdAt: toDate(firstAt) });
    for (const [purpose, granted] of [
      ["service", c.service],
      ["marketing", c.marketing],
    ] as const) {
      if (!granted) continue;
      await db.insert(s.consentRecords).values({
        id: newId("con"),
        restaurantId: r.id,
        customerId: id,
        purpose,
        granted: true,
        noticeVersion: CONSENT_NOTICE_VERSION,
        channel: "qr_web",
        createdAt: toDate(firstAt),
      });
    }
  }

  // A win-back campaign 14 days ago to everyone opted in to marketing at the time.
  const campaignAt = now - 14 * DAY;
  const campaignId = newId("cmp");
  const recipients = DEMO_CUSTOMERS.filter((c) => c.marketing);
  await db.insert(s.campaigns).values({
    id: campaignId,
    restaurantId: r.id,
    name: CAMPAIGN_TEMPLATES.weekday.label,
    template: "weekday",
    audience: "all",
    offerKind: "percent",
    offerValue: 10,
    recipients: recipients.length,
    skipped: 0,
    createdBy: "staff-owner",
    createdAt: toDate(campaignAt),
  });
  const campaignCoupons = new Map<string, string>();
  for (const [i, c] of recipients.entries()) {
    const couponId = newId("cpn");
    const code = `JK-WKD${String.fromCharCode(65 + i)}${String.fromCharCode(80 + i)}${i + 2}`;
    campaignCoupons.set(c.phone, couponId);
    await db.insert(s.coupons).values({
      id: couponId,
      restaurantId: r.id,
      code,
      kind: "percent",
      value: 10,
      label: `${CAMPAIGN_TEMPLATES.weekday.label}: 10% off`,
      minBill: 0,
      maxDiscount: 50000,
      validFrom: toDate(campaignAt),
      validTo: toDate(campaignAt + COUPON_VALID_DAYS * DAY),
      source: "campaign",
      customerId: ids.get(c.phone)!,
      campaignId,
      createdAt: toDate(campaignAt),
    });
    await db.insert(s.outbox).values({
      id: newId("msg"),
      restaurantId: r.id,
      channel: "whatsapp",
      category: "marketing",
      toPhone: c.phone,
      customerId: ids.get(c.phone)!,
      campaignId,
      body: `Hi ${c.name.split(" ")[0]}, quiet weekday? Enjoy 10% off at ${r.name}, Monday to Thursday. Show code ${code} when you order. Reply STOP to stop offers.`,
      status: "simulated_sent",
      adapter: "simulated-whatsapp",
      createdAt: toDate(campaignAt),
    });
  }

  for (const c of DEMO_CUSTOMERS) {
    const customerId = ids.get(c.phone)!;
    for (const daysAgo of [...c.visitsDaysAgo].sort((a, b) => b - a)) {
      const opened = now - daysAgo * DAY - 3 * 3600_000;
      const sessionId = newId("ses");
      const redeem = c.redeemsCampaignDaysAgo === daysAgo ? campaignCoupons.get(c.phone) : undefined;
      await db.insert(s.tableSessions).values({
        id: sessionId,
        restaurantId: r.id,
        tableId: "t4",
        openedAt: toDate(opened),
        closedAt: toDate(opened + 55 * MIN),
        couponId: redeem ?? null,
      });
      const o = await order("t4", sessionId, meal, opened + 3 * MIN, ["confirmed", "cooking", "ready", "served"]);
      const discount = redeem ? { amount: (sub: number) => Math.min(50000, Math.round(sub / 10)), label: "Weekday offer: 10% off" } : undefined;
      const summary = computeBill([o], { taxPercent: r.taxPercent, tipPercent: 5, discount });
      let bill = createBill({ id: newId("bill"), sessionId, summary, splitCount: 1, at: opened + 45 * MIN });
      await saveBill(db, r.id, bill);
      bill = payPart(bill, 0, "upi", opened + 50 * MIN);
      await insertPayment(db, r.id, bill, 0, "upi", opened + 50 * MIN);
      if (redeem) {
        await db.update(s.coupons).set({ redeemedSessionId: sessionId, redeemedAt: toDate(opened + 50 * MIN) }).where(eq(s.coupons.id, redeem));
      }
      await db.insert(s.customerVisits).values({ restaurantId: r.id, customerId, sessionId, linkedAt: toDate(opened + 10 * MIN) });
      await db.insert(s.loyaltyLedger).values({
        id: newId("loy"),
        restaurantId: r.id,
        customerId,
        sessionId,
        delta: 1,
        reason: "earn",
        createdAt: toDate(opened + 50 * MIN),
      });
      if (c.lowRatingDaysAgo === daysAgo) {
        const reviewId = newId("rev");
        await db.insert(s.reviews).values({
          id: reviewId,
          restaurantId: r.id,
          sessionId,
          tableId: "t4",
          rating: 2,
          comment: "Dal was cold and we waited long for the bill.",
          routedTo: "owner",
          createdAt: toDate(opened + 52 * MIN),
        });
        await db.insert(s.ownerAlerts).values({
          id: newId("alr"),
          restaurantId: r.id,
          kind: "low_rating",
          reviewId,
          sessionId,
          message: "2★ from table T4: “Dal was cold and we waited long for the bill.”",
          createdAt: toDate(opened + 52 * MIN),
        });
      }
    }
  }
}
