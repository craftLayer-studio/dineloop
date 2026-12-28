/**
 * Postgres schema (Drizzle). Follows PLAN.md section 5. Every tenant row carries `restaurant_id`
 * and every query in the store filters by it. Money is integer paise; times are UTC timestamptz.
 */
import { sql } from "drizzle-orm";
import type { BillingCycle, BusinessCategory, OutletStatus, PlanId, StaffRole, SubscriptionStatus } from "@/domain";
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

// Organizations, people and access -------------------------------------------------------------------

/** Someone with an email account. `id` is the Neon Auth user id; name and email are copied at sign-in. */
export const appUsers = pgTable("app_users", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  createdAt: ts("created_at").notNull().defaultNow(),
});

/** The paying business. Everything a customer owns hangs off one organization. */
export const organizations = pgTable("organizations", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  legalName: text("legal_name"),
  category: text("category").$type<BusinessCategory>().notNull().default("restaurant"),
  gstin: text("gstin"),
  phone: text("phone"),
  status: text("status").$type<"active" | "suspended">().notNull().default("active"),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const brands = pgTable(
  "brands",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("brands_organization").on(t.organizationId)],
);

/** An outlet. The table keeps its original name because every tenant row already points at `restaurant_id`. */
export const restaurants = pgTable("restaurants", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  city: text("city").notNull(),
  timezone: text("timezone").notNull().default("Asia/Kolkata"),
  taxPercent: doublePrecision("tax_percent").notNull(),
  upiVpa: text("upi_vpa").notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
  googleReviewUrl: text("google_review_url"),
  organizationId: text("organization_id").references(() => organizations.id, { onDelete: "restrict" }),
  brandId: text("brand_id").references(() => brands.id, { onDelete: "set null" }),
  /** Guests can order only at a published outlet. */
  status: text("status").$type<OutletStatus>().notNull().default("published"),
  phone: text("phone"),
  address: text("address"),
  pinCode: text("pin_code"),
  fssaiLicense: text("fssai_license"),
  createdAt: ts("created_at").notNull().defaultNow(),
}, (t) => [index("restaurants_organization").on(t.organizationId)]);

/** Who belongs to an organization and as what. The only source of tenant access for email accounts. */
export const organizationMembers = pgTable(
  "organization_members",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => appUsers.id, { onDelete: "cascade" }),
    role: text("role").$type<StaffRole>().notNull(),
    /** One outlet only, or null for every outlet of the organization. */
    restaurantId: text("restaurant_id").references(() => restaurants.id, { onDelete: "cascade" }),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("organization_members_org_user").on(t.organizationId, t.userId),
    index("organization_members_user").on(t.userId),
  ],
);

/** An emailed or shared invitation. Only the hash of the token is stored. */
export const invitations = pgTable(
  "invitations",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: text("role").$type<StaffRole>().notNull(),
    restaurantId: text("restaurant_id").references(() => restaurants.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    invitedBy: text("invited_by").notNull(),
    expiresAt: ts("expires_at").notNull(),
    acceptedAt: ts("accepted_at"),
    revokedAt: ts("revoked_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("invitations_organization").on(t.organizationId)],
);

/** What the organization pays DineLoop. Never mixed with guest payments. */
export const subscriptions = pgTable("subscriptions", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .unique()
    .references(() => organizations.id, { onDelete: "cascade" }),
  plan: text("plan").$type<PlanId>().notNull(),
  cycle: text("cycle").$type<BillingCycle>().notNull().default("monthly"),
  status: text("status").$type<SubscriptionStatus>().notNull(),
  trialEndsAt: ts("trial_ends_at"),
  currentPeriodEnd: ts("current_period_end"),
  createdAt: ts("created_at").notNull().defaultNow(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

/** Append-only record of who changed what. The application role can insert and read, never edit. */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    restaurantId: text("restaurant_id"),
    actorId: text("actor_id").notNull(),
    actorName: text("actor_name").notNull(),
    action: text("action").notNull(),
    target: text("target"),
    detail: jsonb("detail").$type<Record<string, string | number | boolean | null>>(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("audit_logs_organization_created").on(t.organizationId, t.createdAt)],
);

/** Fixed-window counters shared by every Worker instance. */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull(),
    resetAt: ts("reset_at").notNull(),
  },
  (t) => [index("rate_limits_reset").on(t.resetAt)],
);

// Restaurant staff, tables and menu --------------------------------------------------------------------

export const staffUsers = pgTable(
  "staff_users",
  {
    id: text("id").primaryKey(),
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    role: text("role").$type<StaffRole>().notNull(),
    active: boolean("active").notNull().default(true),
    /** Raised by "sign out everywhere"; a session cookie from an older epoch stops working. */
    sessionEpoch: integer("session_epoch").notNull().default(0),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("staff_users_restaurant_phone").on(t.restaurantId, t.phone)],
);

export const otpChallenges = pgTable(
  "otp_challenges",
  {
    id: text("id").primaryKey(),
    phone: text("phone").notNull(),
    codeHash: text("code_hash").notNull(),
    expiresAt: ts("expires_at").notNull(),
    attempts: integer("attempts").notNull().default(0),
    consumedAt: ts("consumed_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("otp_challenges_phone").on(t.phone)],
);

export const tables = pgTable(
  "tables",
  {
    id: text("id").primaryKey(),
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    seats: integer("seats").notNull(),
    qrToken: text("qr_token").notNull().unique(),
    active: boolean("active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("tables_restaurant").on(t.restaurantId)],
);

export const tableSessions = pgTable(
  "table_sessions",
  {
    id: text("id").primaryKey(),
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    tableId: text("table_id")
      .notNull()
      .references(() => tables.id, { onDelete: "cascade" }),
    openedAt: ts("opened_at").notNull(),
    closedAt: ts("closed_at"),
    /** Coupon applied to this visit's bill, if any. */
    couponId: text("coupon_id"),
  },
  (t) => [
    // A table has at most one open session.
    uniqueIndex("table_sessions_one_open").on(t.tableId).where(sql`${t.closedAt} is null`),
    index("table_sessions_restaurant").on(t.restaurantId),
  ],
);

export const menuCategories = pgTable("menu_categories", {
  id: text("id").primaryKey(),
  restaurantId: text("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const menuItems = pgTable(
  "menu_items",
  {
    id: text("id").primaryKey(),
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => menuCategories.id),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    veg: boolean("veg").notNull(),
    spice: integer("spice").notNull().default(0),
    station: text("station").notNull(),
    prepMinutes: integer("prep_minutes").notNull(),
    available: boolean("available").notNull().default(true),
    photoUrl: text("photo_url"),
    dealLabel: text("deal_label"),
    dealPercentOff: integer("deal_percent_off"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("menu_items_restaurant").on(t.restaurantId)],
);

export const itemVariants = pgTable(
  "item_variants",
  {
    itemId: text("item_id")
      .notNull()
      .references(() => menuItems.id, { onDelete: "cascade" }),
    id: text("id").notNull(),
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    pricePaise: integer("price_paise").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.id] })],
);

export const itemAllergens = pgTable(
  "item_allergens",
  {
    itemId: text("item_id")
      .notNull()
      .references(() => menuItems.id, { onDelete: "cascade" }),
    allergen: text("allergen").notNull(),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.allergen] })],
);

export const orders = pgTable(
  "orders",
  {
    id: text("id").primaryKey(),
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    tableId: text("table_id")
      .notNull()
      .references(() => tables.id, { onDelete: "cascade" }),
    sessionId: text("session_id")
      .notNull()
      .references(() => tableSessions.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    createdAt: ts("created_at").notNull(),
  },
  (t) => [index("orders_session").on(t.sessionId), index("orders_restaurant_status").on(t.restaurantId, t.status)],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    lineNo: integer("line_no").notNull(),
    // No foreign key to menu_items: lines are snapshots and survive menu edits and deletes.
    itemId: text("item_id").notNull(),
    variantId: text("variant_id").notNull(),
    nameSnapshot: text("name_snapshot").notNull(),
    variantSnapshot: text("variant_snapshot").notNull(),
    unitPricePaise: integer("unit_price_paise").notNull(),
    qty: integer("qty").notNull(),
    note: text("note"),
    station: text("station").notNull(),
    prepMinutes: integer("prep_minutes").notNull(),
    /** Per-item kitchen progress: queued | cooking | ready. Defaults keep existing tickets valid. */
    kitchenStatus: text("kitchen_status").$type<"queued" | "cooking" | "ready">().notNull().default("queued"),
  },
  (t) => [index("order_items_order").on(t.orderId)],
);

export const orderStatusEvents = pgTable(
  "order_status_events",
  {
    id: serial("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    at: ts("at").notNull(),
    /** "guest", "system" or a staff user id. */
    actor: text("actor").notNull(),
  },
  (t) => [index("order_status_events_order").on(t.orderId)],
);

export const serviceRequests = pgTable(
  "service_requests",
  {
    id: text("id").primaryKey(),
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    tableId: text("table_id")
      .notNull()
      .references(() => tables.id, { onDelete: "cascade" }),
    sessionId: text("session_id")
      .notNull()
      .references(() => tableSessions.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    createdAt: ts("created_at").notNull(),
    resolvedAt: ts("resolved_at"),
    resolvedBy: text("resolved_by"),
  },
  (t) => [index("service_requests_session").on(t.sessionId)],
);

export interface BillLineJson {
  name: string;
  variantName: string;
  qty: number;
  unitPrice: number;
  total: number;
}

export const bills = pgTable("bills", {
  id: text("id").primaryKey(),
  restaurantId: text("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  sessionId: text("session_id")
    .notNull()
    .unique()
    .references(() => tableSessions.id, { onDelete: "cascade" }),
  lines: jsonb("lines").$type<BillLineJson[]>().notNull(),
  subtotal: integer("subtotal_paise").notNull(),
  discount: integer("discount_paise").notNull().default(0),
  discountLabel: text("discount_label"),
  taxPercent: doublePrecision("tax_percent").notNull(),
  tax: integer("tax_paise").notNull(),
  tipPercent: doublePrecision("tip_percent").notNull(),
  tip: integer("tip_paise").notNull(),
  total: integer("total_paise").notNull(),
  splitCount: integer("split_count").notNull(),
  receiptEmail: text("receipt_email"),
  createdAt: ts("created_at").notNull(),
});

export const billShares = pgTable(
  "bill_shares",
  {
    id: text("id").primaryKey(),
    billId: text("bill_id")
      .notNull()
      .references(() => bills.id, { onDelete: "cascade" }),
    index: integer("idx").notNull(),
    amount: integer("amount_paise").notNull(),
  },
  (t) => [uniqueIndex("bill_shares_bill_idx").on(t.billId, t.index)],
);

export const payments = pgTable(
  "payments",
  {
    id: text("id").primaryKey(),
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    billShareId: text("bill_share_id")
      .notNull()
      .references(() => billShares.id, { onDelete: "cascade" }),
    method: text("method").notNull(),
    amount: integer("amount_paise").notNull(),
    status: text("status").notNull(),
    gateway: text("gateway").notNull().default("simulated"),
    gatewayRef: text("gateway_ref"),
    confirmedBy: text("confirmed_by"),
    createdAt: ts("created_at").notNull(),
  },
  (t) => [
    // At most one successful payment per share, and at most one waiting for staff to check.
    uniqueIndex("payments_one_success").on(t.billShareId).where(sql`${t.status} = 'succeeded'`),
    uniqueIndex("payments_one_pending").on(t.billShareId).where(sql`${t.status} = 'pending'`),
  ],
);

export const reviews = pgTable("reviews", {
  id: text("id").primaryKey(),
  restaurantId: text("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  sessionId: text("session_id")
    .notNull()
    .unique()
    .references(() => tableSessions.id, { onDelete: "cascade" }),
  tableId: text("table_id")
    .notNull()
    .references(() => tables.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  /** Where the review funnel sent the guest: google (4-5 stars with a link set), owner (1-3) or none. */
  routedTo: text("routed_to").notNull().default("none"),
  createdAt: ts("created_at").notNull(),
});

// DineLoop growth layer ------------------------------------------------------------------------------

/** A guest who gave their phone number at one restaurant. Never shared across restaurants. */
export const customers = pgTable(
  "customers",
  {
    id: text("id").primaryKey(),
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    phone: text("phone_e164").notNull(),
    name: text("name"),
    /** Random token for the one-tap opt-out link in messages. */
    optOutToken: text("opt_out_token").notNull().unique(),
    createdAt: ts("created_at").notNull(),
  },
  (t) => [uniqueIndex("customers_restaurant_phone").on(t.restaurantId, t.phone)],
);

/** Append-only consent ledger (DPDP): one row per decision, per purpose. The latest row wins. */
export const consentRecords = pgTable(
  "consent_records",
  {
    id: text("id").primaryKey(),
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    purpose: text("purpose").$type<"service" | "marketing">().notNull(),
    granted: boolean("granted").notNull(),
    noticeVersion: text("notice_version").notNull(),
    channel: text("channel").notNull(),
    sessionId: text("session_id"),
    createdAt: ts("created_at").notNull(),
  },
  (t) => [index("consent_records_customer").on(t.customerId)],
);

/** Links a visit (table session) to a customer. */
export const customerVisits = pgTable(
  "customer_visits",
  {
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    sessionId: text("session_id")
      .notNull()
      .references(() => tableSessions.id, { onDelete: "cascade" }),
    linkedAt: ts("linked_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.customerId, t.sessionId] }), index("customer_visits_session").on(t.sessionId)],
);

/** Loyalty stamps: +1 per paid visit (unique per visit), -STAMPS_PER_CARD when a card is turned into a reward. */
export const loyaltyLedger = pgTable(
  "loyalty_ledger",
  {
    id: text("id").primaryKey(),
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    sessionId: text("session_id").notNull(),
    delta: integer("delta").notNull(),
    reason: text("reason").$type<"earn" | "reward">().notNull(),
    createdAt: ts("created_at").notNull(),
  },
  (t) => [uniqueIndex("loyalty_once_per_visit").on(t.customerId, t.sessionId, t.reason)],
);

export const coupons = pgTable(
  "coupons",
  {
    id: text("id").primaryKey(),
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    kind: text("kind").$type<"percent" | "flat">().notNull(),
    value: integer("value").notNull(),
    label: text("label").notNull(),
    minBill: integer("min_bill_paise").notNull().default(0),
    maxDiscount: integer("max_discount_paise"),
    validFrom: ts("valid_from").notNull(),
    validTo: ts("valid_to").notNull(),
    source: text("source").$type<"game" | "loyalty" | "campaign">().notNull(),
    customerId: text("customer_id").references(() => customers.id, { onDelete: "set null" }),
    campaignId: text("campaign_id"),
    wonSessionId: text("won_session_id"),
    redeemedSessionId: text("redeemed_session_id").unique(),
    redeemedAt: ts("redeemed_at"),
    createdAt: ts("created_at").notNull(),
  },
  (t) => [uniqueIndex("coupons_restaurant_code").on(t.restaurantId, t.code)],
);

/** One spin of the wheel per paid visit. */
export const gamePlays = pgTable("game_plays", {
  id: text("id").primaryKey(),
  restaurantId: text("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  sessionId: text("session_id")
    .notNull()
    .unique()
    .references(() => tableSessions.id, { onDelete: "cascade" }),
  customerId: text("customer_id"),
  game: text("game").notNull().default("spin"),
  prizeId: text("prize_id").notNull(),
  couponId: text("coupon_id").notNull(),
  playedAt: ts("played_at").notNull(),
});

/** Private alerts for the owner, e.g. a 1-3 star review to follow up. */
export const ownerAlerts = pgTable(
  "owner_alerts",
  {
    id: text("id").primaryKey(),
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    reviewId: text("review_id"),
    sessionId: text("session_id"),
    message: text("message").notNull(),
    createdAt: ts("created_at").notNull(),
    resolvedAt: ts("resolved_at"),
    resolvedBy: text("resolved_by"),
  },
  (t) => [index("owner_alerts_restaurant").on(t.restaurantId)],
);

export const campaigns = pgTable("campaigns", {
  id: text("id").primaryKey(),
  restaurantId: text("restaurant_id")
    .notNull()
    .references(() => restaurants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  template: text("template").notNull(),
  audience: text("audience").notNull(),
  offerKind: text("offer_kind").$type<"percent" | "flat">().notNull(),
  offerValue: integer("offer_value").notNull(),
  detail: text("detail"),
  recipients: integer("recipients").notNull(),
  skipped: integer("skipped").notNull(),
  createdBy: text("created_by").notNull(),
  createdAt: ts("created_at").notNull(),
});

/** Messages "sent" by the simulated WhatsApp adapter. Nothing leaves the server. */
export const outbox = pgTable(
  "outbox",
  {
    id: text("id").primaryKey(),
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    channel: text("channel").notNull(),
    category: text("category").$type<"marketing" | "utility">().notNull(),
    toPhone: text("to_phone").notNull(),
    customerId: text("customer_id"),
    campaignId: text("campaign_id"),
    body: text("body").notNull(),
    status: text("status").notNull(),
    adapter: text("adapter").notNull(),
    createdAt: ts("created_at").notNull(),
  },
  (t) => [index("outbox_restaurant").on(t.restaurantId)],
);

/** Cafeteria / campus / workplace site. Separate tenant from restaurant tables. */
export const cafeteriaSites = pgTable("cafeteria_sites", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").references(() => organizations.id, { onDelete: "restrict" }),
  name: text("name").notNull(),
  city: text("city").notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const cafeteriaOutlets = pgTable(
  "cafeteria_outlets",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => cafeteriaSites.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    vendorName: text("vendor_name").notNull(),
    qrToken: text("qr_token").notNull().unique(),
    active: boolean("active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("cafeteria_outlets_site").on(t.siteId)],
);

export const cafeteriaMenuItems = pgTable(
  "cafeteria_menu_items",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => cafeteriaSites.id, { onDelete: "cascade" }),
    outletId: text("outlet_id")
      .notNull()
      .references(() => cafeteriaOutlets.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    pricePaise: integer("price_paise").notNull(),
    veg: boolean("veg").notNull(),
    available: boolean("available").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("cafeteria_menu_items_outlet").on(t.outletId)],
);

export const entitlementGroups = pgTable(
  "entitlement_groups",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => cafeteriaSites.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: text("kind").$type<"full" | "part" | "none">().notNull(),
    percentCovered: integer("percent_covered").notNull(),
    dailyCapPaise: integer("daily_cap_paise"),
  },
  (t) => [index("entitlement_groups_site").on(t.siteId)],
);

export const cafeteriaMembers = pgTable(
  "cafeteria_members",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => cafeteriaSites.id, { onDelete: "cascade" }),
    employeeCode: text("employee_code").notNull(),
    displayName: text("display_name").notNull(),
    groupId: text("group_id")
      .notNull()
      .references(() => entitlementGroups.id),
    active: boolean("active").notNull().default(true),
  },
  (t) => [uniqueIndex("cafeteria_members_site_code").on(t.siteId, t.employeeCode)],
);

export const cafeteriaOrders = pgTable(
  "cafeteria_orders",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => cafeteriaSites.id, { onDelete: "cascade" }),
    outletId: text("outlet_id")
      .notNull()
      .references(() => cafeteriaOutlets.id, { onDelete: "cascade" }),
    memberId: text("member_id")
      .notNull()
      .references(() => cafeteriaMembers.id),
    pickupToken: text("pickup_token").notNull(),
    status: text("status").notNull(),
    grossPaise: integer("gross_paise").notNull(),
    subsidyPaise: integer("subsidy_paise").notNull(),
    dinerPayablePaise: integer("diner_payable_paise").notNull(),
    /** Staff-confirmed pay-at-counter timestamp. Null until the counter confirms cash/UPI received. */
    counterPaidAt: ts("counter_paid_at"),
    createdAt: ts("created_at").notNull(),
  },
  (t) => [
    index("cafeteria_orders_outlet_status").on(t.outletId, t.status),
    index("cafeteria_orders_site_created").on(t.siteId, t.createdAt),
    uniqueIndex("cafeteria_orders_site_token").on(t.siteId, t.pickupToken),
  ],
);

export const cafeteriaOrderItems = pgTable(
  "cafeteria_order_items",
  {
    id: serial("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => cafeteriaOrders.id, { onDelete: "cascade" }),
    itemId: text("item_id").notNull(),
    nameSnapshot: text("name_snapshot").notNull(),
    unitPricePaise: integer("unit_price_paise").notNull(),
    qty: integer("qty").notNull(),
  },
  (t) => [index("cafeteria_order_items_order").on(t.orderId)],
);

/** Append-only institution subsidy spend. Corrections would be reversing rows, not updates. */
export const subsidyLedger = pgTable(
  "subsidy_ledger",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => cafeteriaSites.id, { onDelete: "cascade" }),
    orderId: text("order_id")
      .notNull()
      .references(() => cafeteriaOrders.id, { onDelete: "cascade" }),
    memberId: text("member_id")
      .notNull()
      .references(() => cafeteriaMembers.id),
    groupId: text("group_id")
      .notNull()
      .references(() => entitlementGroups.id),
    amountPaise: integer("amount_paise").notNull(),
    createdAt: ts("created_at").notNull(),
  },
  (t) => [index("subsidy_ledger_member_created").on(t.memberId, t.createdAt)],
);
