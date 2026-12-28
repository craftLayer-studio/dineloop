/**
 * The store: data access and use cases on Postgres (Drizzle). Route handlers and pages call these functions only.
 * See src/server/db for the schema and connection.
 *
 * Every function that touches tenant data is wrapped here, so it always runs with row-level security limited to
 * one outlet, table or campus. Add new tenant functions through `outlet`, `atTable` or `campus`; anything exported
 * without a wrapper is listed in `isolation.test.ts` with the reason.
 */
import { eq, sql } from "drizzle-orm";
import { DEMO_CAFETERIA } from "../cafeteria-seed";
import { rootDb, schema as s, withTenant, type DbOrTx, type Tx } from "../db/client";
import { currentSiteId } from "../db/scope";
import { demoCodes, lastDemoActivityAt, seedDemo, wipeDemo } from "../seed-db";
import * as admin from "./admin";
import * as auth from "./auth";
import * as cafeteria from "./cafeteria";
import { StoreError } from "./errors";
import * as audits from "./audit";
import * as crm from "./crm";
import * as growth from "./growth";
import * as orgs from "./organizations";
import * as reports from "./reports";
import * as service from "./table-service";

export { StoreError } from "./errors";
export { withTenant } from "../db/client";

/** Wrap a function whose first argument is the outlet id. */
function outlet<A extends unknown[], R>(fn: (restaurantId: string, ...rest: A) => Promise<R>) {
  return (restaurantId: string, ...rest: A): Promise<R> => withTenant({ restaurantId }, () => fn(restaurantId, ...rest));
}

/** Wrap a function whose first argument is the organization id. */
function organization<A extends unknown[], R>(fn: (organizationId: string, ...rest: A) => Promise<R>) {
  return (organizationId: string, ...rest: A): Promise<R> => withTenant({ organizationId }, () => fn(organizationId, ...rest));
}

/** Wrap a guest function whose first argument is the table id; the table decides the outlet. */
function atTable<A extends unknown[], R>(fn: (tableId: string, ...rest: A) => Promise<R>) {
  return async (tableId: string, ...rest: A): Promise<R> => {
    const db = await rootDb();
    const [row] = await db.select({ restaurantId: s.tables.restaurantId }).from(s.tables).where(eq(s.tables.id, tableId));
    if (!row) throw new StoreError(404, "Unknown table");
    return withTenant({ restaurantId: row.restaurantId }, () => fn(tableId, ...rest));
  };
}

/** Wrap a campus function. It joins the campus scope opened by the route; without one it can only reach the demo. */
function campus<A extends unknown[], R>(fn: (...args: A) => Promise<R>) {
  return (...args: A): Promise<R> => withTenant({ siteId: currentSiteId() ?? DEMO_CAFETERIA.id }, () => fn(...args));
}

/** Wrap a guest campus function whose first argument is a counter QR token. */
function atCounter<A extends unknown[], R>(fn: (token: string, ...rest: A) => Promise<R>) {
  return async (token: string, ...rest: A): Promise<R> => {
    const { siteId } = await cafeteria.outletByToken(token);
    return withTenant({ siteId }, () => fn(token, ...rest));
  };
}

const DEMO_IDLE_MS = 3 * 3_600_000;
const DEMO_LOCK = 72_001;

async function restartDemo(now: number, when: (tx: Tx) => Promise<boolean> = async () => true): Promise<void> {
  const db = await rootDb();
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${DEMO_LOCK})`);
    if (!(await when(tx))) return;
    const codes = await demoCodes(tx);
    await wipeDemo(tx);
    await seedDemo(tx, now, codes);
  });
}

/** Delete the demo restaurant and campus and seed them again. No other organization is touched. */
export const resetDemo = (now = Date.now()): Promise<void> => restartDemo(now);

/**
 * Start the shared demo over when nobody has used it for three hours, so a visitor never meets tickets that
 * are a day late. Does nothing in a database without the demo.
 */
export async function refreshIdleDemo(now = Date.now()): Promise<void> {
  const isIdle = async (db: DbOrTx) => {
    const at = await lastDemoActivityAt(db);
    return at !== undefined && now - at > DEMO_IDLE_MS;
  };
  if (await isIdle(await rootDb())) await restartDemo(now, isIdle);
}

// Table service
export type { FloorTable, GuestView, OwnerView, StaffView } from "./table-service";
export const getRestaurant = outlet(service.getRestaurant);
export const listTables = outlet(service.listTables);
export const listSessions = outlet(service.listSessions);
export const setOrderStatus = outlet(service.setOrderStatus);
export const setOrderItemKitchenStatus = outlet(service.setOrderItemKitchenStatus);
export const resolveRequest = outlet(service.resolveRequest);
export const collectCash = outlet(service.collectCash);
export const collectPayment = outlet(service.collectPayment);
export const rejectPayment = outlet(service.rejectPayment);
export const staffBill = outlet(service.staffBill);
export const closeVisit = outlet(service.closeVisit);
export const staffView = outlet(service.staffView);
export const ownerView = outlet(service.ownerView);
export const joinTable = atTable(service.joinTable);
export const guestView = atTable(service.guestView);
export const placeOrder = atTable(service.placeOrder);
export const createRequest = atTable(service.createRequest);
export const prepareBill = atTable(service.prepareBill);
export const payShare = atTable(service.payShare);
export const addReview = atTable(service.addReview);

// Reports
export type { DayTakings, ReportRange, SalesReport } from "./reports";
export { REPORT_RANGES } from "./reports";
export const dailyTakings = outlet(reports.dailyTakings);
export const salesReport = outlet(reports.salesReport);

// Tables, menu and settings
export type { TableWithToken, TokenTable } from "./admin";
export { tableForToken } from "./admin";
export const listTablesWithTokens = outlet(admin.listTablesWithTokens);
export const rotateTableToken = outlet(admin.rotateTableToken);
export const addTable = outlet(admin.addTable);
export const removeTable = outlet(admin.removeTable);
export const ownerMenu = outlet(admin.ownerMenu);
export const addCategory = outlet(admin.addCategory);
export const updateCategory = outlet(admin.updateCategory);
export const deleteCategory = outlet(admin.deleteCategory);
export const addMenuItem = outlet(admin.addMenuItem);
export const updateMenuItem = outlet(admin.updateMenuItem);
export const setItemAvailable = outlet(admin.setItemAvailable);
export const importMenu = outlet(admin.importMenu);
export const deleteMenuItem = outlet(admin.deleteMenuItem);
export const updateOwnerSettings = outlet(admin.updateOwnerSettings);

// Organizations, team and plan
export type { Account, BusinessView, NewBusiness, OutletProfile, TeamView, Workspace } from "./organizations";
export {
  INVITATION_DAYS,
  acceptInvitation,
  auditOrganization,
  createOrganization,
  invitationByToken,
  memberStaff,
  siteForOrganization,
  workspacesFor,
} from "./organizations";
export const outletProfile = outlet(orgs.outletProfile);
export const updateOutletProfile = outlet(orgs.updateOutletProfile);
export const outletSetup = outlet(orgs.outletSetup);
export const setOutletStatus = outlet(orgs.setOutletStatus);
export const businessView = organization(orgs.businessView);
export const updateBusiness = organization(orgs.updateBusiness);
export const addOutlet = organization(orgs.addOutlet);
export const teamView = organization(orgs.teamView);
export const createInvitation = organization(orgs.createInvitation);
export const revokeInvitation = organization(orgs.revokeInvitation);
export const changeMember = organization(orgs.changeMember);
export const removeMember = organization(orgs.removeMember);

// Audit trail. `audit` must run inside an open tenant scope: see `asStaff` in session.ts.
export type { AuditEntry, AuditRow } from "./audit";
export { audit } from "./audit";
export const listAudit = organization(audits.listAudit);

// Phone sign-in and staff
export type { StaffUser } from "./auth";
export { getStaffUser, readSession, requestOtp, revokeSessions, sessionEpoch, signSession, verifyOtp, verifySession } from "./auth";
export const listStaff = outlet(auth.listStaff);

// Customers, loyalty and campaigns
export type { CampaignInput, CampaignResult, CustomerRow, GrowthSummary, LoyaltySummary } from "./crm";
export type { GuestGrowth } from "./growth";
export { optOutByToken } from "./growth";
export const captureCustomer = atTable(growth.captureCustomer);
export const applyCoupon = atTable(growth.applyCoupon);
export const spinForVisit = atTable(growth.spinForVisit);
export const withdrawConsent = outlet(growth.withdrawConsent);
export const listCustomers = outlet(crm.listCustomers);
export const sendCampaign = outlet(crm.sendCampaign);
export const campaignResults = outlet(crm.campaignResults);
export const listOutbox = outlet(crm.listOutbox);
export const listAlerts = outlet(crm.listAlerts);
export const resolveAlert = outlet(crm.resolveAlert);
export const updateSettings = outlet(crm.updateSettings);
export const growthSummary = outlet(crm.growthSummary);
export const loyaltySummary = outlet(crm.loyaltySummary);

// Campus
export type {
  CafeteriaOrderView,
  CafeteriaOutletSummary,
  CafeteriaOutletView,
  CafeteriaQueueView,
  CafeteriaQuote,
  CafeteriaSiteView,
  InstitutionReport,
} from "./cafeteria";
export { MAX_DAILY_CAP_PAISE, outletByToken } from "./cafeteria";
export const cafeteriaOutletView = atCounter(cafeteria.cafeteriaOutletView);
export const quoteCafeteriaOrder = atCounter(cafeteria.quoteCafeteriaOrder);
export const placeCafeteriaOrder = atCounter(cafeteria.placeCafeteriaOrder);
export const cafeteriaOrderForToken = atCounter(cafeteria.cafeteriaOrderForToken);
export const cafeteriaSiteView = campus(cafeteria.cafeteriaSiteView);
export const campusCounters = campus(cafeteria.campusCounters);
export const cafeteriaQueue = campus(cafeteria.cafeteriaQueue);
export const confirmCafeteriaCounterPayment = campus(cafeteria.confirmCafeteriaCounterPayment);
export const setCafeteriaOrderStatus = campus(cafeteria.setCafeteriaOrderStatus);
export const institutionReport = campus(cafeteria.institutionReport);
export const setCafeteriaOutletActive = campus(cafeteria.setCafeteriaOutletActive);
export const upsertCafeteriaMember = campus(cafeteria.upsertCafeteriaMember);
export const updateEntitlementGroup = campus(cafeteria.updateEntitlementGroup);
