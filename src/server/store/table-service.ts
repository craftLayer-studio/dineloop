/**
 * Table service use cases: guest visit (join, order, call, bill, pay, review) and the staff and owner views.
 * Every write that reads-then-writes a visit runs in a transaction that locks the session row.
 */
import { and, asc, desc, eq, gte, isNull } from "drizzle-orm";
import {
  buildOrderItems,
  canRevise,
  canSetItemKitchenStatus,
  claimPart,
  computeBill,
  createBill,
  createOrder,
  deriveTableState,
  formatINR,
  InvalidTransitionError,
  isFullyPaid,
  isValidEmail,
  kitchenStatusOf,
  MAX_REVIEW_COMMENT,
  orderBoard,
  payPart,
  routeReview,
  startOfDay,
  summarizeDay,
  syncOrderStatusFromItems,
  transitionOrder,
  type Bill,
  type Cart,
  type ItemKitchenStatus,
  type Menu,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type Restaurant,
  type Review,
  type ReviewRoute,
  type ServiceRequest,
  type ServiceRequestKind,
  type Station,
  type Table,
  type TableSession,
  type TableState,
} from "@/domain";
import { getDb, schema as s, type DbOrTx, type Tx } from "../db/client";
import { StoreError } from "./errors";
import { guestGrowth, onVisitPaid, settleCoupon, visitDiscount, type GuestGrowth } from "./growth";
import {
  insertOrder,
  insertPayment,
  loadBill,
  loadBills,
  loadMenu,
  loadOpenRequests,
  loadOrders,
  loadRestaurant,
  loadTable,
  loadTables,
  newId,
  openSessions,
  saveAllItemKitchenStatus,
  saveBill,
  saveItemKitchenStatus,
  saveOrderStatus,
  settlePending,
  toDate,
  toMs,
  toRequest,
  toSession,
  toTable,
  type TableRow,
} from "./repo";

export async function getRestaurant(restaurantId: string): Promise<Restaurant> {
  return loadRestaurant(await getDb(), restaurantId);
}

export async function listTables(restaurantId: string): Promise<Table[]> {
  return (await loadTables(await getDb(), restaurantId)).map(toTable);
}

/** The session a guest is acting in. It must belong to the table; it may be closed (for reviews). */
async function getSession(db: DbOrTx, table: TableRow, sessionId: string, lock = false): Promise<TableSession> {
  const q = db
    .select()
    .from(s.tableSessions)
    .where(
      and(
        eq(s.tableSessions.id, sessionId),
        eq(s.tableSessions.tableId, table.id),
        eq(s.tableSessions.restaurantId, table.restaurantId),
      ),
    );
  const [row] = lock ? await q.for("update") : await q;
  if (!row) throw new StoreError(404, "This table visit has ended. Scan the QR code again.");
  return toSession(row);
}

function requireOpen(session: TableSession): void {
  if (session.closedAt !== undefined) throw new StoreError(409, "This table visit is already closed.");
}

/** Run a guest write in a transaction with the visit locked. */
async function withVisit<T>(
  tableId: string,
  sessionId: string,
  fn: (tx: Tx, ctx: { table: TableRow; session: TableSession }) => Promise<T>,
): Promise<T> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const table = await loadTable(tx, tableId);
    const session = await getSession(tx, table, sessionId, true);
    return fn(tx, { table, session });
  });
}

/** Join the table's open session, or start one. Scanning the QR at a free table opens it. */
export async function joinTable(tableId: string, now = Date.now()): Promise<TableSession> {
  const db = await getDb();
  const table = await loadTable(db, tableId);
  // The partial unique index allows one open session per table, so concurrent scans share one visit.
  await db
    .insert(s.tableSessions)
    .values({ id: newId("ses"), restaurantId: table.restaurantId, tableId: table.id, openedAt: toDate(now) })
    .onConflictDoNothing();
  const [row] = await db
    .select()
    .from(s.tableSessions)
    .where(and(eq(s.tableSessions.tableId, table.id), isNull(s.tableSessions.closedAt)));
  return toSession(row);
}

export interface GuestView {
  restaurant: Restaurant;
  table: Table;
  menu: Menu;
  session: TableSession;
  orders: Order[];
  openRequests: ServiceRequest[];
  bill?: Bill;
  review?: Review;
  growth: GuestGrowth;
  now: number;
}

type ReviewRow = typeof s.reviews.$inferSelect;

const toReview = (r: ReviewRow): Review => ({
  id: r.id,
  sessionId: r.sessionId,
  tableId: r.tableId,
  rating: r.rating as Review["rating"],
  comment: r.comment ?? undefined,
  at: toMs(r.createdAt),
});

export async function guestView(tableId: string, sessionId: string, now = Date.now()): Promise<GuestView> {
  const db = await getDb();
  const table = await loadTable(db, tableId);
  const session = await getSession(db, table, sessionId);
  const rid = table.restaurantId;
  const [restaurant, menu, orders, openRequests, bill, reviewRows, growth] = await Promise.all([
    loadRestaurant(db, rid),
    loadMenu(db, rid),
    loadOrders(db, rid, { sessionIds: [session.id] }),
    loadOpenRequests(db, rid, session.id),
    loadBill(db, rid, session.id),
    db
      .select()
      .from(s.reviews)
      .where(and(eq(s.reviews.restaurantId, rid), eq(s.reviews.sessionId, session.id))),
    guestGrowth(db, rid, session.id, now),
  ]);
  return {
    restaurant,
    table: toTable(table),
    menu,
    session,
    orders,
    openRequests,
    bill,
    review: reviewRows[0] ? toReview(reviewRows[0]) : undefined,
    growth,
    now,
  };
}

async function deleteBill(tx: Tx, restaurantId: string, billId: string) {
  await tx.delete(s.bills).where(and(eq(s.bills.id, billId), eq(s.bills.restaurantId, restaurantId)));
}

export async function placeOrder(tableId: string, sessionId: string, cart: Cart, now = Date.now()): Promise<Order> {
  return withVisit(tableId, sessionId, async (tx, { table, session }) => {
    requireOpen(session);
    const rid = table.restaurantId;
    const bill = await loadBill(tx, rid, session.id);
    if (bill && !canRevise(bill)) throw new StoreError(409, "This bill is already being paid. Once it is settled, scan the code again to order more.");
    const built = buildOrderItems(await loadMenu(tx, rid), cart);
    if (!built.ok) throw new StoreError(400, built.errors.join("; "));
    const order = createOrder({ id: newId("ord"), restaurantId: rid, tableId: table.id, sessionId: session.id, items: built.items, at: now });
    await insertOrder(tx, order, "guest");
    // New items invalidate a bill that nobody has paid yet.
    if (bill) await deleteBill(tx, rid, bill.id);
    return order;
  });
}

export async function setOrderStatus(
  restaurantId: string,
  orderId: string,
  to: OrderStatus,
  now = Date.now(),
  actor = "staff",
): Promise<Order> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(s.orders)
      .where(and(eq(s.orders.id, orderId), eq(s.orders.restaurantId, restaurantId)))
      .for("update");
    if (!row) throw new StoreError(404, "Unknown order");
    const [current] = await loadOrders(tx, restaurantId, { orderId });
    if (to === "cancelled" && (await loadBill(tx, restaurantId, current.sessionId))) {
      throw new StoreError(409, "A bill exists for this table; cancel before billing.");
    }
    let next: Order;
    try {
      next = transitionOrder(current, to, now);
    } catch (err) {
      if (err instanceof InvalidTransitionError) throw new StoreError(409, err.message);
      throw err;
    }
    await saveOrderStatus(tx, next, actor);
    if (to === "cooking" || to === "ready") {
      await saveAllItemKitchenStatus(tx, next.id, to);
      next = { ...next, items: next.items.map((item) => ({ ...item, kitchenStatus: to })) };
    }
    return next;
  });
}

/**
 * Mark one kitchen item cooking or ready. The order becomes cooking when any item starts,
 * and ready when every item is ready. Optional `station` restricts the change to that station's ticket.
 */
export async function setOrderItemKitchenStatus(
  restaurantId: string,
  orderId: string,
  itemId: number,
  to: Exclude<ItemKitchenStatus, "queued">,
  now = Date.now(),
  actor = "staff",
  station?: Station,
): Promise<Order> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(s.orders)
      .where(and(eq(s.orders.id, orderId), eq(s.orders.restaurantId, restaurantId)))
      .for("update");
    if (!row) throw new StoreError(404, "Unknown order");
    const [current] = await loadOrders(tx, restaurantId, { orderId });
    if (current.status !== "confirmed" && current.status !== "cooking") {
      throw new StoreError(409, "Kitchen can update items only after the order is sent to the kitchen.");
    }
    const item = current.items.find((i) => i.id === itemId);
    if (!item) throw new StoreError(404, "Unknown order item");
    if (station && item.station !== station) {
      throw new StoreError(403, "This item belongs to another station.");
    }
    const from = kitchenStatusOf(item);
    if (!canSetItemKitchenStatus(from, to)) {
      throw new StoreError(409, `Cannot move an item from ${from} to ${to}`);
    }
    if (from !== to) await saveItemKitchenStatus(tx, orderId, itemId, to);
    const withItem: Order = {
      ...current,
      items: current.items.map((i) => (i.id === itemId ? { ...i, kitchenStatus: to } : i)),
    };
    const next = syncOrderStatusFromItems(withItem, now);
    let persisted = current;
    for (const event of next.events.slice(current.events.length)) {
      persisted = { ...persisted, status: event.status, events: [...persisted.events, event] };
      await saveOrderStatus(tx, persisted, actor);
    }
    return next;
  });
}

export async function createRequest(
  tableId: string,
  sessionId: string,
  kind: ServiceRequestKind,
  now = Date.now(),
): Promise<ServiceRequest> {
  return withVisit(tableId, sessionId, async (tx, { table, session }) => {
    requireOpen(session);
    // One open request per kind per visit: tapping "call waiter" twice does not page staff twice.
    const open = (await loadOpenRequests(tx, table.restaurantId, session.id)).find((r) => r.kind === kind);
    if (open) return open;
    const request: ServiceRequest = { id: newId("req"), tableId: table.id, sessionId: session.id, kind, createdAt: now };
    await tx.insert(s.serviceRequests).values({
      id: request.id,
      restaurantId: table.restaurantId,
      tableId: table.id,
      sessionId: session.id,
      kind,
      createdAt: toDate(now),
    });
    return request;
  });
}

export async function resolveRequest(
  restaurantId: string,
  requestId: string,
  now = Date.now(),
  actor = "staff",
): Promise<ServiceRequest> {
  const db = await getDb();
  const where = and(eq(s.serviceRequests.id, requestId), eq(s.serviceRequests.restaurantId, restaurantId));
  const [row] = await db.select().from(s.serviceRequests).where(where);
  if (!row) throw new StoreError(404, "Unknown request");
  if (row.resolvedAt) return toRequest(row);
  const [updated] = await db
    .update(s.serviceRequests)
    .set({ resolvedAt: toDate(now), resolvedBy: actor })
    .where(and(where, isNull(s.serviceRequests.resolvedAt)))
    .returning();
  return toRequest(updated ?? row);
}

/** Create or revise the bill for a session with a tip and an even split. */
export async function prepareBill(
  tableId: string,
  sessionId: string,
  opts: { tipPercent: number; splitCount: number },
  now = Date.now(),
): Promise<Bill> {
  return withVisit(tableId, sessionId, async (tx, { table, session }) => {
    requireOpen(session);
    const rid = table.restaurantId;
    const existing = await loadBill(tx, rid, session.id);
    if (existing && !canRevise(existing)) throw new StoreError(409, "Payment has started; the split is locked.");
    const orders = await loadOrders(tx, rid, { sessionIds: [session.id] });
    if (orders.some((o) => o.status === "placed")) {
      throw new StoreError(409, "An order is still waiting for staff to confirm it.");
    }
    const restaurant = await loadRestaurant(tx, rid);
    let bill: Bill;
    try {
      const plain = computeBill(orders, { taxPercent: restaurant.taxPercent, tipPercent: opts.tipPercent });
      const discount = await visitDiscount(tx, rid, session.id, plain.subtotal, now);
      const summary = discount
        ? computeBill(orders, { taxPercent: restaurant.taxPercent, tipPercent: opts.tipPercent, discount })
        : plain;
      bill = createBill({ id: existing?.id ?? newId("bill"), sessionId: session.id, summary, splitCount: opts.splitCount, at: now });
    } catch (err) {
      throw new StoreError(400, err instanceof Error ? err.message : "Invalid bill");
    }
    if (bill.summary.total === 0) throw new StoreError(409, "The coupon covers everything, so there is nothing to pay. Your waiter closes the table.");
    await saveBill(tx, rid, bill);
    return bill;
  });
}

/** Close the visit once every share is paid: free the table, clear requests, award loyalty. */
async function closeIfPaid(tx: Tx, restaurantId: string, session: TableSession, bill: Bill, now: number): Promise<void> {
  if (!isFullyPaid(bill)) return;
  await tx.update(s.tableSessions).set({ closedAt: toDate(now) }).where(eq(s.tableSessions.id, session.id));
  await tx
    .update(s.serviceRequests)
    .set({ resolvedAt: toDate(now), resolvedBy: "system" })
    .where(and(eq(s.serviceRequests.sessionId, session.id), isNull(s.serviceRequests.resolvedAt)));
  await onVisitPaid(tx, restaurantId, session.id, bill, now);
}

/** The bill of an open visit, or the error a pay action should show. */
async function billToPay(tx: Tx, restaurantId: string, session: TableSession): Promise<Bill> {
  requireOpen(session);
  const bill = await loadBill(tx, restaurantId, session.id);
  if (!bill) throw new StoreError(409, "Prepare the bill first.");
  return bill;
}

/** Refuse when the share is no longer the amount the person was looking at, for example after another phone split again. */
function requireAmount(bill: Bill, partIndex: number, amount: number | undefined): void {
  const part = bill.parts[partIndex];
  if (amount !== undefined && part && part.amount !== amount) {
    throw new StoreError(409, `The bill has changed. This share is now ${formatINR(part.amount)}.`);
  }
}

function orConflict<T>(fn: () => T): T {
  try {
    return fn();
  } catch (err) {
    throw new StoreError(409, err instanceof Error ? err.message : "Payment failed");
  }
}

/**
 * A guest says they paid one share. In the demo that simulates a payment. At a real restaurant it only asks staff
 * to check: the share stays unpaid until `collectPayment` confirms the money.
 */
export async function payShare(
  tableId: string,
  sessionId: string,
  opts: { partIndex: number; method: PaymentMethod; amount?: number; receiptEmail?: string },
  now = Date.now(),
): Promise<Bill> {
  return withVisit(tableId, sessionId, async (tx, { table, session }) => {
    const rid = table.restaurantId;
    const existing = await billToPay(tx, rid, session);
    if (opts.receiptEmail !== undefined && !isValidEmail(opts.receiptEmail)) {
      throw new StoreError(400, "That email address does not look right.");
    }
    requireAmount(existing, opts.partIndex, opts.amount);
    const { isDemo } = await loadRestaurant(tx, rid);
    let bill = orConflict(() => (isDemo ? payPart : claimPart)(existing, opts.partIndex, opts.method, now));
    await insertPayment(tx, rid, bill, opts.partIndex, opts.method, now, isDemo ? {} : { status: "pending", gateway: "manual" });
    if (opts.receiptEmail) {
      bill = { ...bill, receiptEmail: opts.receiptEmail };
      await tx.update(s.bills).set({ receiptEmail: opts.receiptEmail }).where(eq(s.bills.id, bill.id));
    }
    await closeIfPaid(tx, rid, session, bill, now);
    return bill;
  });
}

async function requireOwnTable(restaurantId: string, tableId: string): Promise<void> {
  const table = await loadTable(await getDb(), tableId);
  if (table.restaurantId !== restaurantId) throw new StoreError(404, "Unknown table");
}

/**
 * Staff confirm the money for one share arrived, whether the guest reported it first or paid at the counter.
 * The confirming staff member is stored on the payment.
 */
export async function collectPayment(
  restaurantId: string,
  tableId: string,
  sessionId: string,
  partIndex: number,
  method: PaymentMethod,
  now = Date.now(),
  actor = "staff",
  amount?: number,
): Promise<Bill> {
  await requireOwnTable(restaurantId, tableId);
  return withVisit(tableId, sessionId, async (tx, { session }) => {
    const existing = await billToPay(tx, restaurantId, session);
    requireAmount(existing, partIndex, amount);
    const bill = orConflict(() => payPart(existing, partIndex, method, now));
    if (!(await settlePending(tx, bill.id, partIndex, "succeeded", actor, method))) {
      await insertPayment(tx, restaurantId, bill, partIndex, method, now, { gateway: "manual", confirmedBy: actor });
    }
    await closeIfPaid(tx, restaurantId, session, bill, now);
    return bill;
  });
}

/** Staff took cash for one share. */
export async function collectCash(
  restaurantId: string,
  tableId: string,
  sessionId: string,
  partIndex: number,
  now = Date.now(),
  actor?: string,
): Promise<Bill> {
  return collectPayment(restaurantId, tableId, sessionId, partIndex, "cash", now, actor);
}

/** Staff could not find the money a guest reported. The share can be paid again. */
export async function rejectPayment(
  restaurantId: string,
  tableId: string,
  sessionId: string,
  partIndex: number,
  actor: string,
): Promise<Bill> {
  await requireOwnTable(restaurantId, tableId);
  return withVisit(tableId, sessionId, async (tx, { session }) => {
    const bill = await billToPay(tx, restaurantId, session);
    if (!(await settlePending(tx, bill.id, partIndex, "failed", actor))) throw new StoreError(409, "There is no payment to check on this share.");
    return (await loadBill(tx, restaurantId, session.id))!;
  });
}

/** Staff make the bill for a table that did not do it on a phone. An existing bill keeps its tip and split. */
export async function staffBill(restaurantId: string, tableId: string, sessionId: string, now = Date.now()): Promise<Bill> {
  await requireOwnTable(restaurantId, tableId);
  const existing = await loadBill(await getDb(), restaurantId, sessionId);
  return prepareBill(tableId, sessionId, { tipPercent: existing?.summary.tipPercent ?? 0, splitCount: existing?.parts.length ?? 1 }, now);
}

/**
 * Staff free a table without a fully paid bill: guests who left without ordering, walked out, or whose coupon
 * covered everything. Nothing is marked as paid. Returns what was left unpaid, for the activity log.
 */
export async function closeVisit(
  restaurantId: string,
  tableId: string,
  sessionId: string,
  now = Date.now(),
  actor = "staff",
): Promise<{ label: string; unpaid: number }> {
  await requireOwnTable(restaurantId, tableId);
  return withVisit(tableId, sessionId, async (tx, { table, session }) => {
    requireOpen(session);
    const orders = await loadOrders(tx, restaurantId, { sessionIds: [session.id] });
    if (orders.some((o) => ACTIVE.includes(o.status))) throw new StoreError(409, "Serve or cancel the open orders of this table first.");
    const bill = await loadBill(tx, restaurantId, session.id);
    if (bill?.parts.some((p) => p.claimed)) throw new StoreError(409, "A guest says they paid. Confirm or refuse that payment first.");
    const { taxPercent } = await loadRestaurant(tx, restaurantId);
    const plain = computeBill(orders, { taxPercent, tipPercent: 0 });
    const discount = await visitDiscount(tx, restaurantId, session.id, plain.subtotal, now);
    const owed = discount ? computeBill(orders, { taxPercent, tipPercent: 0, discount }).total : plain.total;
    const unpaid = bill ? bill.parts.reduce((sum, p) => sum + (p.payment ? 0 : p.amount), 0) : owed;
    await settleCoupon(tx, restaurantId, session.id, discount !== undefined && owed === 0, now);
    await tx.update(s.tableSessions).set({ closedAt: toDate(now) }).where(eq(s.tableSessions.id, session.id));
    await tx
      .update(s.serviceRequests)
      .set({ resolvedAt: toDate(now), resolvedBy: actor })
      .where(and(eq(s.serviceRequests.sessionId, session.id), isNull(s.serviceRequests.resolvedAt)));
    return { label: table.label, unpaid };
  });
}

export async function addReview(
  tableId: string,
  sessionId: string,
  input: { rating: Review["rating"]; comment?: string },
  now = Date.now(),
): Promise<Review & { routedTo: ReviewRoute; googleReviewUrl?: string }> {
  return withVisit(tableId, sessionId, async (tx, { table, session }) => {
    const rid = table.restaurantId;
    const bill = await loadBill(tx, rid, session.id);
    if (!bill || !isFullyPaid(bill)) throw new StoreError(409, "Reviews open after the bill is paid.");
    const [dupe] = await tx.select({ id: s.reviews.id }).from(s.reviews).where(eq(s.reviews.sessionId, session.id));
    if (dupe) throw new StoreError(409, "Thanks, we already have your review.");
    const restaurant = await loadRestaurant(tx, rid);
    const route = routeReview(input.rating, restaurant.googleReviewUrl);
    const review: Review = {
      id: newId("rev"),
      sessionId: session.id,
      tableId: table.id,
      rating: input.rating,
      comment: input.comment?.trim().slice(0, MAX_REVIEW_COMMENT) || undefined,
      at: now,
    };
    await tx.insert(s.reviews).values({
      id: review.id,
      restaurantId: rid,
      sessionId: session.id,
      tableId: table.id,
      rating: review.rating,
      comment: review.comment ?? null,
      routedTo: route,
      createdAt: toDate(now),
    });
    if (route === "owner") {
      await tx.insert(s.ownerAlerts).values({
        id: newId("alr"),
        restaurantId: rid,
        kind: "low_rating",
        reviewId: review.id,
        sessionId: session.id,
        message: `${review.rating}★ from table ${table.label}${review.comment ? `: “${review.comment}”` : " (no comment)"}`,
        createdAt: toDate(now),
      });
    }
    return { ...review, routedTo: route, googleReviewUrl: restaurant.googleReviewUrl };
  });
}

export interface FloorTable {
  table: Table;
  state: TableState;
  sessionId?: string;
  openedAt?: number;
  activeOrders: number;
  billDue?: number;
  /** Something was ordered and nothing waits for confirmation, so staff can make the bill. */
  canBill: boolean;
  /** `claimed` is set when the guest says this share is paid and staff should check. */
  unpaidShares?: { index: number; amount: number; claimed?: PaymentMethod }[];
}

export interface StaffView {
  restaurant: Restaurant;
  floor: FloorTable[];
  /** Orders that are not served or cancelled, oldest first. */
  activeOrders: Order[];
  openRequests: ServiceRequest[];
  now: number;
}

const ACTIVE: OrderStatus[] = ["placed", "confirmed", "cooking", "ready"];

export async function staffView(restaurantId: string, now = Date.now()): Promise<StaffView> {
  const db = await getDb();
  const [restaurant, tables, sessions, requests] = await Promise.all([
    loadRestaurant(db, restaurantId),
    loadTables(db, restaurantId),
    openSessions(db, restaurantId),
    loadOpenRequests(db, restaurantId),
  ]);
  const sessionIds = sessions.map((x) => x.id);
  const [sessionOrders, bills, activeOrders] = await Promise.all([
    loadOrders(db, restaurantId, { sessionIds }),
    loadBills(db, restaurantId, { sessionIds }),
    loadOrders(db, restaurantId, { statuses: ACTIVE }),
  ]);
  const floor = tables.map((row): FloorTable => {
    const sessionRow = sessions.find((x) => x.tableId === row.id);
    const session = sessionRow ? toSession(sessionRow) : undefined;
    const bill = session && bills.find((b) => b.sessionId === session.id);
    const orders = session ? sessionOrders.filter((o) => o.sessionId === session.id) : [];
    return {
      table: toTable(row),
      state: deriveTableState({ session, orders, requests, bill }),
      sessionId: session?.id,
      openedAt: session?.openedAt,
      activeOrders: orders.filter((o) => ACTIVE.includes(o.status)).length,
      canBill: !bill && orders.some((o) => o.status !== "cancelled") && !orders.some((o) => o.status === "placed"),
      billDue: bill ? bill.parts.reduce((sum, p) => sum + (p.payment ? 0 : p.amount), 0) : undefined,
      unpaidShares: bill ? bill.parts.filter((p) => !p.payment).map((p) => ({ index: p.index, amount: p.amount, claimed: p.claimed?.method })) : undefined,
    };
  });
  return { restaurant, floor, activeOrders, openRequests: requests, now };
}

export async function ownerView(restaurantId: string, now = Date.now()) {
  const db = await getDb();
  const since = startOfDay(now);
  const staff = await staffView(restaurantId, now);
  const [todaysOrders, billRows, reviewRows] = await Promise.all([
    loadOrders(db, restaurantId, { createdSince: since }),
    // Bills paid today may belong to visits that opened before midnight, so load every bill with a payment today.
    db
      .selectDistinct({ sessionId: s.bills.sessionId })
      .from(s.bills)
      .innerJoin(s.billShares, eq(s.billShares.billId, s.bills.id))
      .innerJoin(s.payments, eq(s.payments.billShareId, s.billShares.id))
      .where(and(eq(s.bills.restaurantId, restaurantId), gte(s.payments.createdAt, toDate(since)))),
    db
      .select()
      .from(s.reviews)
      .where(and(eq(s.reviews.restaurantId, restaurantId), gte(s.reviews.createdAt, toDate(since))))
      .orderBy(desc(s.reviews.createdAt)),
  ]);
  const bills = await loadBills(db, restaurantId, { sessionIds: billRows.map((b) => b.sessionId) });
  const reviews = reviewRows.map(toReview);
  return {
    restaurant: staff.restaurant,
    since,
    now,
    summary: summarizeDay({ orders: todaysOrders, bills, reviews, since }),
    tablesInUse: staff.floor.filter((f) => f.state !== "free").length,
    tableCount: staff.floor.length,
    floor: staff.floor,
    orderBoard: orderBoard(staff.activeOrders, now),
    recentReviews: reviews.slice(0, 5),
  };
}

export type OwnerView = Awaited<ReturnType<typeof ownerView>>;

/** Sessions of a restaurant, newest first (used by seeds and tests). */
export async function listSessions(restaurantId: string): Promise<TableSession[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(s.tableSessions)
    .where(eq(s.tableSessions.restaurantId, restaurantId))
    .orderBy(asc(s.tableSessions.openedAt));
  return rows.map(toSession);
}
