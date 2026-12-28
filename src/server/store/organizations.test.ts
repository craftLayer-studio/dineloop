import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { TRIAL_DAYS, type StaffRole } from "@/domain";
import { rootDb, schema as s, withTenant } from "../db/client";
import * as store from ".";

const NOW = Date.UTC(2026, 10, 19, 8, 0);
const DAY = 86_400_000;
let n = 0;
const person = (name: string): store.Account => ({ id: `u-${++n}-${name}`, email: `${name}${n}@example.com`, name, emailVerified: true });

async function status(p: Promise<unknown>): Promise<number | undefined> {
  return p.then(
    () => undefined,
    (e: unknown) => (e instanceof store.StoreError ? e.status : -1),
  );
}

async function startBusiness(owner: store.Account) {
  const ids = await store.createOrganization(owner, { businessName: "Asha Foods", category: "cafe", outletName: "Asha Cafe", city: "Pune" }, NOW);
  const staff = (await store.memberStaff(owner, ids.restaurantId))!;
  return { ...ids, staff };
}

async function join(org: { organizationId: string; staff: store.StaffUser }, who: store.Account, role: StaffRole, restaurantId?: string) {
  const { token } = await store.createInvitation(org.organizationId, org.staff, { email: who.email, role, restaurantId }, NOW);
  return store.acceptInvitation(token, who, NOW + 1);
}

describe("organizations", () => {
  let owner: store.Account;
  let org: Awaited<ReturnType<typeof startBusiness>>;

  beforeEach(async () => {
    owner = person("asha");
    org = await startBusiness(owner);
  });

  it("starts a business as a draft outlet with an owner and a Growth trial", async () => {
    expect(org.staff.role).toBe("owner");
    const view = await store.businessView(org.organizationId);
    expect(view.outlets).toMatchObject([{ name: "Asha Cafe", status: "draft" }]);
    expect(view.subscription).toMatchObject({ plan: "growth", status: "trialing", trialEndsAt: NOW + TRIAL_DAYS * DAY });
    expect((await store.listAudit(org.organizationId)).map((r) => r.action)).toEqual(["business.created"]);
  });

  it("checks the sign-up form", async () => {
    const base = { businessName: "Ok Foods", category: "cafe" as const, outletName: "Ok", city: "Pune" };
    expect(await status(store.createOrganization(owner, { ...base, businessName: " " }, NOW))).toBe(400);
    expect(await status(store.createOrganization(owner, { ...base, category: "casino" as never }, NOW))).toBe(400);
  });

  it("caps how many businesses one account can own", async () => {
    for (let i = 0; i < 4; i++) await startBusiness(owner);
    expect(await status(startBusiness(owner))).toBe(409);
  });

  it("publishes only after the required steps, and a draft table says it is closed", async () => {
    const rid = org.restaurantId;
    expect(await status(store.setOutletStatus(rid, "published"))).toBe(409);
    await store.updateOutletProfile(rid, { name: "Asha Cafe", city: "Pune", address: "12 MG Road", phone: "98200 11111", pinCode: "411001" });
    await store.importMenu(rid, "Coffee, Filter coffee, 60, veg");
    await store.addTable(rid, { label: "T1", seats: 2 });
    const [table] = await store.listTablesWithTokens(rid);
    expect((await store.tableForToken(table.qrToken)).open).toBe(false);
    await store.setOutletStatus(rid, "published");
    expect((await store.tableForToken(table.qrToken)).open).toBe(true);
    await (await rootDb()).update(s.organizations).set({ status: "suspended" }).where(eq(s.organizations.id, org.organizationId));
    expect((await store.tableForToken(table.qrToken)).open).toBe(false);
    expect(await store.memberStaff(owner, rid)).toBeUndefined();
  });

  it("validates licence, PIN, phone and GSTIN", async () => {
    const rid = org.restaurantId;
    const base = { name: "Asha Cafe", city: "Pune" };
    expect(await status(store.updateOutletProfile(rid, { ...base, pinCode: "0110" }))).toBe(400);
    expect(await status(store.updateOutletProfile(rid, { ...base, fssaiLicense: "123" }))).toBe(400);
    expect(await status(store.updateOutletProfile(rid, { ...base, phone: "123" }))).toBe(400);
    expect(await status(store.updateBusiness(org.organizationId, { name: "Asha Foods", gstin: "27AAPFU0939F1ZX" }))).toBe(400);
    expect(await status(store.updateBusiness(org.organizationId, { name: "Asha Foods", gstin: "27AAPFU0939F1ZV" }))).toBeUndefined();
  });

  it("adds outlets only on Pro", async () => {
    expect(await status(store.addOutlet(org.organizationId, { name: "Second", city: "Mumbai" }, NOW))).toBe(402);
    await (await rootDb()).update(s.subscriptions).set({ plan: "pro", status: "active" }).where(eq(s.subscriptions.organizationId, org.organizationId));
    const { id } = await store.addOutlet(org.organizationId, { name: "Second", city: "Mumbai" }, NOW);
    expect(await store.memberStaff(owner, id)).toMatchObject({ role: "owner", restaurantId: id });
  });

  it("invites by email: right person only, once, and before it expires", async () => {
    const meena = person("meena");
    const { id, token } = await store.createInvitation(org.organizationId, org.staff, { email: meena.email.toUpperCase(), role: "waiter" }, NOW);
    const [row] = await (await rootDb()).select().from(s.invitations).where(eq(s.invitations.id, id));
    expect(JSON.stringify(row)).not.toContain(token);
    expect(await store.invitationByToken(token, NOW)).toMatchObject({ organizationName: "Asha Foods", role: "waiter" });
    expect(await status(store.acceptInvitation(token, person("thief"), NOW))).toBe(403);
    expect(await status(store.acceptInvitation(token, meena, NOW + 8 * DAY))).toBe(404);
    expect(await store.acceptInvitation(token, meena, NOW)).toEqual({ restaurantId: org.restaurantId });
    expect(await status(store.acceptInvitation(token, meena, NOW))).toBe(404);
    expect(await store.memberStaff(meena, org.restaurantId)).toMatchObject({ role: "waiter" });
  });

  it("asks for a proven email before anyone joins", async () => {
    const meena = person("meena");
    const { token } = await store.createInvitation(org.organizationId, org.staff, { email: meena.email, role: "waiter" }, NOW);
    expect(await status(store.acceptInvitation(token, { ...meena, emailVerified: false }, NOW))).toBe(403);
    expect(await store.memberStaff(meena, org.restaurantId)).toBeUndefined();
    expect(await store.acceptInvitation(token, meena, NOW)).toEqual({ restaurantId: org.restaurantId });
  });

  it("cancels the open invitations of someone who lost their access", async () => {
    const admin = person("admin");
    await join(org, admin, "admin");
    const adminStaff = (await store.memberStaff(admin, org.restaurantId))!;
    const { token } = await store.createInvitation(org.organizationId, adminStaff, { email: "friend@example.com", role: "manager" }, NOW);
    await store.removeMember(org.organizationId, org.staff, adminStaff.id);
    expect(await status(store.invitationByToken(token, NOW))).toBe(404);
  });

  it("does not let an admin replace an owner's invitation", async () => {
    const admin = person("admin");
    await join(org, admin, "admin");
    const adminStaff = (await store.memberStaff(admin, org.restaurantId))!;
    const { token } = await store.createInvitation(org.organizationId, org.staff, { email: "partner@example.com", role: "owner" }, NOW);
    expect(await status(store.createInvitation(org.organizationId, adminStaff, { email: "partner@example.com", role: "waiter" }, NOW))).toBe(403);
    expect(await store.invitationByToken(token, NOW)).toMatchObject({ role: "owner" });
  });

  it("stops a cancelled or replaced invitation", async () => {
    const meena = person("meena");
    const first = await store.createInvitation(org.organizationId, org.staff, { email: meena.email, role: "waiter" }, NOW);
    const second = await store.createInvitation(org.organizationId, org.staff, { email: meena.email, role: "cashier" }, NOW);
    expect(await status(store.invitationByToken(first.token, NOW))).toBe(404);
    await store.revokeInvitation(org.organizationId, org.staff, second.id, NOW);
    expect(await status(store.acceptInvitation(second.token, meena, NOW))).toBe(404);
  });

  it("does not let an admin touch owners or make admins", async () => {
    const admin = person("admin");
    await join(org, admin, "admin");
    const adminStaff = (await store.memberStaff(admin, org.restaurantId))!;
    expect(await status(store.createInvitation(org.organizationId, adminStaff, { email: "x@example.com", role: "owner" }, NOW))).toBe(403);
    expect(await status(store.changeMember(org.organizationId, adminStaff, org.staff.id, { role: "waiter" }))).toBe(403);
    expect(await status(store.changeMember(org.organizationId, adminStaff, adminStaff.id, { role: "owner" }))).toBe(403);
    expect(await status(store.removeMember(org.organizationId, adminStaff, org.staff.id))).toBe(403);
  });

  it("always keeps one owner", async () => {
    expect(await status(store.removeMember(org.organizationId, org.staff, org.staff.id))).toBe(409);
    expect(await status(store.changeMember(org.organizationId, org.staff, org.staff.id, { role: "manager" }))).toBe(409);
    await join(org, person("partner"), "owner");
    expect(await status(store.removeMember(org.organizationId, org.staff, org.staff.id))).toBeUndefined();
    expect(await store.memberStaff(owner, org.restaurantId)).toBeUndefined();
  });

  it("limits a member to the outlet they were given", async () => {
    await (await rootDb()).update(s.subscriptions).set({ plan: "pro", status: "active" }).where(eq(s.subscriptions.organizationId, org.organizationId));
    const { id: second } = await store.addOutlet(org.organizationId, { name: "Second", city: "Mumbai" }, NOW);
    const cook = person("cook");
    await join(org, cook, "kitchen", second);
    expect(await store.memberStaff(cook, second)).toMatchObject({ role: "kitchen" });
    expect(await store.memberStaff(cook, org.restaurantId)).toBeUndefined();
  });

  it("refuses to change a member or invitation of another business", async () => {
    const other = await startBusiness(person("ravi"));
    const { id } = await store.createInvitation(other.organizationId, other.staff, { email: "z@example.com", role: "waiter" }, NOW);
    expect(await status(store.removeMember(org.organizationId, org.staff, other.staff.id))).toBe(404);
    expect(await status(store.revokeInvitation(org.organizationId, org.staff, id, NOW))).toBe(404);
    expect(await status(store.createInvitation(org.organizationId, org.staff, { email: "q@example.com", role: "waiter", restaurantId: other.restaurantId }, NOW))).toBe(404);
  });

  it("writes the change and its audit row together or not at all", async () => {
    const actor = { id: org.staff.id, name: org.staff.name };
    await withTenant({ restaurantId: org.restaurantId }, async () => {
      await store.addCategory(org.restaurantId, "Snacks");
      await store.audit(actor, { action: "menu.category_added", target: "Snacks" }, NOW);
    });
    await expect(
      withTenant({ restaurantId: org.restaurantId }, async () => {
        await store.addCategory(org.restaurantId, "Lost");
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");
    expect((await store.ownerMenu(org.restaurantId)).categories.map((c) => c.name)).toEqual(["Snacks"]);
    expect((await store.listAudit(org.organizationId))[0]).toMatchObject({ action: "menu.category_added", target: "Snacks", actor: "asha" });
  });

  it("locks loyalty and campaigns when the trial ends but keeps service running", async () => {
    const rid = org.restaurantId;
    await store.importMenu(rid, "Coffee, Filter coffee, 60, veg");
    await store.addTable(rid, { label: "T1", seats: 2 });
    const [table] = await store.listTablesWithTokens(rid);
    const { id: sessionId } = await store.joinTable(table.id, NOW);
    const later = NOW + (TRIAL_DAYS + 1) * DAY;
    expect((await store.guestView(table.id, sessionId, NOW)).growth.loyalty).toBe(true);
    const lapsed = await store.guestView(table.id, sessionId, later);
    expect(lapsed.growth.loyalty).toBe(false);
    expect(lapsed.menu.items).toHaveLength(1);
    const input = { template: "winback", audience: "all", offerKind: "percent", offerValue: 10 } as const;
    expect(await status(store.sendCampaign(rid, org.staff.id, input, "https://x.example", later))).toBe(402);
    expect(await status(store.sendCampaign(rid, org.staff.id, input, "https://x.example", NOW))).toBe(503);
  });
});
