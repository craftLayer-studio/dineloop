/**
 * Two businesses at once. Everything here tries to cross from one to the other: with a manipulated id, with raw SQL
 * inside a tenant scope, and with many requests in parallel.
 */
import { eq, sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb, rootDb, schema as s, withTenant } from "../db/client";
import { DEMO_RESTAURANT } from "../seed";
import * as store from ".";

const NOW = Date.UTC(2026, 10, 19, 8, 0);
const asha: store.Account = { id: "user-asha", email: "asha@example.com", name: "Asha" };
const ravi: store.Account = { id: "user-ravi", email: "ravi@example.com", name: "Ravi" };

interface Business {
  organizationId: string;
  rid: string;
  tableId: string;
  token: string;
  itemId: string;
}

async function status(p: Promise<unknown>): Promise<number | undefined> {
  return p.then(
    () => undefined,
    (e: unknown) => (e instanceof store.StoreError ? e.status : -1),
  );
}

async function openBusiness(account: store.Account, name: string): Promise<Business> {
  const { organizationId, restaurantId: rid } = await store.createOrganization(
    account,
    { businessName: name, category: "cafe", outletName: name, city: "Pune" },
    NOW,
  );
  await store.importMenu(rid, `Mains, ${name} thali, 200, veg`);
  await store.addTable(rid, { label: "T1", seats: 4 });
  await store.updateOutletProfile(rid, { name, city: "Pune", address: "12 MG Road, Camp" });
  await store.setOutletStatus(rid, "published");
  const [table] = await store.listTablesWithTokens(rid);
  const menu = await store.ownerMenu(rid);
  return { organizationId, rid, tableId: table.id, token: table.qrToken, itemId: menu.items[0].id };
}

/** Seat a party, order one dish and serve it. */
async function serveOne(b: Business) {
  const { id: sessionId } = await store.joinTable(b.tableId, NOW);
  const { menu } = await store.guestView(b.tableId, sessionId, NOW);
  const order = await store.placeOrder(b.tableId, sessionId, [{ itemId: b.itemId, variantId: menu.items[0].variants[0].id, qty: 1 }], NOW);
  for (const to of ["confirmed", "cooking", "ready", "served"] as const) await store.setOrderStatus(b.rid, order.id, to, NOW);
  return { sessionId, order };
}

describe("tenant isolation", () => {
  let a: Business;
  let b: Business;

  beforeEach(async () => {
    const db = await rootDb();
    for (const id of [asha.id, ravi.id]) {
      const owned = await db.select().from(s.organizationMembers).where(eq(s.organizationMembers.userId, id));
      // Earlier businesses stay in the database on purpose: more tenants make a leak more likely to show.
      for (const m of owned) await db.delete(s.organizationMembers).where(eq(s.organizationMembers.id, m.id));
    }
    await store.resetDemo(NOW);
    a = await openBusiness(asha, "Asha Cafe");
    b = await openBusiness(ravi, "Ravi Dhaba");
  });

  it("lets both businesses work at the same time and keeps their screens apart", async () => {
    const [visitA, visitB] = await Promise.all([serveOne(a), serveOne(b)]);
    const [viewA, viewB] = await Promise.all([store.staffView(a.rid, NOW), store.staffView(b.rid, NOW)]);
    expect(viewA.floor.map((f) => f.sessionId)).toEqual([visitA.sessionId]);
    expect(viewB.floor.map((f) => f.sessionId)).toEqual([visitB.sessionId]);
    expect((await store.ownerMenu(a.rid)).items.map((i) => i.name)).toEqual(["Asha Cafe thali"]);
    expect((await store.ownerMenu(b.rid)).items.map((i) => i.name)).toEqual(["Ravi Dhaba thali"]);
  });

  it("refuses ids that belong to the other business", async () => {
    const { sessionId, order } = await serveOne(b);
    const input = { categoryId: "x", name: "Stolen", description: "", veg: true, spice: 0 as const, station: "curry" as const, prepMinutes: 5, allergens: [], variants: [{ name: "Regular", price: 100 }], available: true };
    expect(await status(store.setItemAvailable(a.rid, b.itemId, false))).toBe(404);
    expect(await status(store.deleteMenuItem(a.rid, b.itemId))).toBe(404);
    expect(await status(store.updateMenuItem(a.rid, b.itemId, input))).toBeGreaterThanOrEqual(400);
    expect(await status(store.rotateTableToken(a.rid, b.tableId))).toBe(404);
    expect(await status(store.removeTable(a.rid, b.tableId))).toBe(404);
    expect(await status(store.setOrderStatus(a.rid, order.id, "cancelled", NOW))).toBe(404);
    expect(await status(store.collectCash(a.rid, b.tableId, sessionId, 0, NOW))).toBe(404);
    expect((await store.ownerMenu(b.rid)).items[0]).toMatchObject({ name: "Ravi Dhaba thali", available: true });
    expect((await store.tableForToken(b.token)).tableId).toBe(b.tableId);
  });

  it("does not give a guest of one table another business's session", async () => {
    const { sessionId } = await serveOne(b);
    expect(await status(store.guestView(a.tableId, sessionId, NOW))).toBe(404);
    expect(await status(store.placeOrder(a.tableId, sessionId, [{ itemId: a.itemId, variantId: "regular", qty: 1 }], NOW))).toBe(404);
  });

  it("hides other tenants from raw SQL that forgets a filter", async () => {
    await serveOne(b);
    await withTenant({ restaurantId: a.rid }, async () => {
      const db = await getDb();
      expect(new Set((await db.select().from(s.menuItems)).map((r) => r.restaurantId))).toEqual(new Set([a.rid]));
      expect((await db.select().from(s.restaurants)).map((r) => r.id)).toEqual([a.rid]);
      expect((await db.select().from(s.organizations)).map((r) => r.id)).toEqual([a.organizationId]);
      expect(await db.select().from(s.orders)).toEqual([]);
      expect(await db.select().from(s.orderItems)).toEqual([]);
      expect(await db.select().from(s.cafeteriaSites)).toEqual([]);
      const changed = await db.update(s.menuItems).set({ name: "Hacked" }).where(eq(s.menuItems.id, b.itemId)).returning();
      expect(changed).toEqual([]);
    });
  });

  it("refuses to write a row into another tenant", async () => {
    const write = withTenant({ restaurantId: a.rid }, async () => {
      await (await getDb()).insert(s.menuCategories).values({ id: "planted", restaurantId: b.rid, name: "Planted", sortOrder: 9 });
    });
    await expect(write).rejects.toThrow();
    expect((await store.ownerMenu(b.rid)).categories.map((c) => c.id)).not.toContain("planted");
  });

  it("cannot read sign-in codes, rate limits or unlisted tables from a tenant scope", async () => {
    for (const table of ["otp_challenges", "rate_limits"]) {
      await expect(withTenant({ restaurantId: a.rid }, async () => (await getDb()).execute(sql.raw(`select * from ${table}`)))).rejects.toThrow();
    }
  });

  it("keeps history append-only", async () => {
    for (const statement of ["update audit_logs set action = 'x'", "delete from audit_logs", "delete from payments", "delete from orders"]) {
      await expect(withTenant({ restaurantId: a.rid }, async () => (await getDb()).execute(sql.raw(statement)))).rejects.toThrow();
    }
  });

  it("does not mix tenants under parallel load, and drops the scope afterwards", async () => {
    const seen = await Promise.all(
      Array.from({ length: 30 }, async (_, i) => {
        const rid = [a.rid, b.rid, DEMO_RESTAURANT.id][i % 3];
        const rows = await withTenant({ restaurantId: rid }, async () => {
          await new Promise((done) => setTimeout(done, i % 5));
          return (await getDb()).select({ rid: s.tables.restaurantId }).from(s.tables);
        });
        return { rid, rows: new Set(rows.map((r) => r.rid)) };
      }),
    );
    for (const { rid, rows } of seen) expect(rows).toEqual(new Set([rid]));
    const [role] = (await (await rootDb()).execute<{ role: string; rid: string | null }>(sql`select current_user as role, current_setting('app.restaurant_id', true) as rid`)).rows;
    expect(role.role).not.toBe("dineloop_app");
    expect(role.rid || null).toBeNull();
  });

  it("refuses to open a second tenant inside a tenant's transaction", async () => {
    await expect(withTenant({ restaurantId: a.rid }, () => store.ownerMenu(b.rid))).rejects.toThrow(/another tenant/);
  });

  it("covers every table with row-level security and gives the app role no way around it", async () => {
    const db = await rootDb();
    const open = await db.execute<{ relname: string }>(
      sql`select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`,
    );
    expect(open.rows).toEqual([]);
    const role = await db.execute(sql`select rolbypassrls, rolsuper, rolcanlogin from pg_roles where rolname = 'dineloop_app'`);
    expect(role.rows).toEqual([{ rolbypassrls: false, rolsuper: false, rolcanlogin: false }]);
  });

  it("leaves other businesses alone when the demo is reset", async () => {
    const { sessionId } = await serveOne(a);
    await store.resetDemo(NOW);
    expect((await store.guestView(a.tableId, sessionId, NOW)).orders).toHaveLength(1);
    expect((await store.ownerMenu(b.rid)).items).toHaveLength(1);
  });

  it("refuses the old way of resetting the demo, which emptied the outlets of everyone", async () => {
    const refused = await (await rootDb()).execute(sql`truncate table restaurants cascade`).catch((e: { cause?: Error }) => String(e.cause));
    expect(refused).toContain("truncate is not allowed on restaurants");
    expect((await store.staffView(a.rid, NOW)).floor.length).toBeGreaterThan(0);
  });

  it("gives an outlet only to accounts with a membership in its business", async () => {
    expect(await store.memberStaff(asha, a.rid)).toMatchObject({ role: "owner", organizationId: a.organizationId });
    expect(await store.memberStaff(asha, b.rid)).toBeUndefined();
    expect(await store.memberStaff(asha, DEMO_RESTAURANT.id)).toBeUndefined();
    expect((await store.workspacesFor(asha.id)).flatMap((w) => w.outlets.map((o) => o.id))).toEqual([a.rid]);
  });

  it("keeps the demo campus out of reach of other businesses", async () => {
    expect(await store.siteForOrganization(a.organizationId)).toBeUndefined();
    expect(await store.siteForOrganization("org-" + DEMO_RESTAURANT.id)).toBeDefined();
  });

  /** Anything the store exports without a tenant wrapper must be listed here with a reason. */
  it("exports no unscoped tenant function by accident", () => {
    const unscoped: Record<string, string> = {
      acceptInvitation: "token names the business; email must match",
      audit: "joins the scope opened by asStaff or asOrganization",
      auditOrganization: "opens an organization scope itself",
      createOrganization: "the tenant does not exist yet",
      getStaffUser: "sign-in lookup by signed cookie",
      invitationByToken: "token lookup",
      memberStaff: "turns an outlet id into access through a membership row",
      optOutByToken: "token names the customer, then opens that outlet's scope",
      outletByToken: "token lookup",
      readSession: "cookie check, no database",
      refreshIdleDemo: "deletes and seeds demo rows only",
      requestOtp: "demo sign-in",
      resetDemo: "deletes and seeds demo rows only",
      revokeSessions: "acts on the signed-in staff id",
      sessionEpoch: "acts on the signed-in staff id",
      signSession: "cookie signing, no database",
      siteForOrganization: "organization id comes from the signed-in member",
      tableForToken: "token lookup",
      verifyOtp: "demo sign-in",
      verifySession: "cookie check, no database",
      withTenant: "opens a scope",
      workspacesFor: "memberships of the signed-in account",
    };
    const wrapped = /withTenant/;
    const bare = Object.entries(store)
      .filter(([, v]) => typeof v === "function" && !/^class /.test(String(v)) && !wrapped.test(String(v)))
      .map(([name]) => name);
    expect(bare.filter((name) => !(name in unscoped))).toEqual([]);
  });
});
