/**
 * Organizations: sign-up, outlets, team, invitations and the plan. `provision*` and lookups by user or token run
 * on the unscoped connection because no tenant is known yet; everything else is wrapped in `index.ts`.
 */
import { createHash } from "node:crypto";
import { and, asc, eq, gt, isNull, or, sql } from "drizzle-orm";
import {
  canAddOutlet,
  canAssignRole,
  canPublish,
  hasFeature,
  isBusinessCategory,
  isStaffRole,
  isValidEmail,
  isValidFssai,
  isValidGstin,
  isValidPin,
  isValidVpa,
  normalizeIndianMobile,
  setupSteps,
  slugify,
  trialEnd,
  type BusinessCategory,
  type Feature,
  type OutletSetup,
  type OutletStatus,
  type StaffRole,
  type Subscription,
} from "@/domain";
import { getDb, rootDb, schema as s, withTenant, type DbOrTx } from "../db/client";
import { audit } from "./audit";
import type { StaffUser } from "./auth";
import { StoreError } from "./errors";
import { newId, newToken, optMs, toDate, toMs } from "./repo";

/** A signed-in email account (Neon Auth user). */
export interface Account {
  id: string;
  email: string;
  name: string;
  /** The person proved the address is theirs. Needed to accept an invitation, not to sign up. */
  emailVerified?: boolean;
}

export const INVITATION_DAYS = 7;
const MAX_ORGANIZATIONS_PER_ACCOUNT = 5;
const MAX_OPEN_INVITATIONS = 50;
const DAY = 86_400_000;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const normalEmail = (email: string) => email.trim().toLowerCase();

function text(value: string, label: string, min: number, max: number): string {
  const clean = value.trim().replace(/\s+/g, " ");
  if (clean.length < min || clean.length > max) throw new StoreError(400, `${label} must be ${min} to ${max} characters.`);
  return clean;
}

/** Optional text that must match a format when given. Empty clears it. */
function optional(value: string | undefined, valid: (v: string) => boolean, message: string): string | null {
  const clean = value?.trim();
  if (!clean) return null;
  if (!valid(clean)) throw new StoreError(400, message);
  return clean;
}

function phone(value: string | undefined): string | null {
  if (!value?.trim()) return null;
  const clean = normalizeIndianMobile(value);
  if (!clean) throw new StoreError(400, "Enter a 10-digit Indian mobile number.");
  return clean;
}

async function saveAccount(db: DbOrTx, account: Account): Promise<void> {
  const values = { email: normalEmail(account.email), name: account.name.trim() || account.email };
  await db
    .insert(s.appUsers)
    .values({ id: account.id, ...values })
    .onConflictDoUpdate({ target: s.appUsers.id, set: values });
}

// Sign-up ------------------------------------------------------------------------------------------------

export interface NewBusiness {
  businessName: string;
  category: BusinessCategory;
  outletName: string;
  city: string;
}

function newOutletValues(organizationId: string, brandId: string | null, name: string, city: string) {
  const id = `${slugify(name).slice(0, 24)}-${newToken().slice(0, 8).toLowerCase().replace(/[^a-z0-9]/g, "x")}`;
  return { id, slug: id, organizationId, brandId, name, city, taxPercent: 5, upiVpa: "", isDemo: false, status: "draft" as const };
}

/** Create the business, its first outlet (a draft), the owner's membership and a 14-day Growth trial. */
export async function createOrganization(account: Account, input: NewBusiness, now = Date.now()) {
  const businessName = text(input.businessName, "Business name", 2, 80);
  const outletName = text(input.outletName, "Outlet name", 2, 80);
  const city = text(input.city, "City", 2, 60);
  if (!isBusinessCategory(input.category)) throw new StoreError(400, "Pick a business type.");
  const db = await rootDb();
  return db.transaction(async (tx) => {
    await saveAccount(tx, account);
    // Serialises double submits from one account.
    await tx.select().from(s.appUsers).where(eq(s.appUsers.id, account.id)).for("update");
    const owned = await tx
      .select({ id: s.organizationMembers.id })
      .from(s.organizationMembers)
      .where(and(eq(s.organizationMembers.userId, account.id), eq(s.organizationMembers.role, "owner")));
    if (owned.length >= MAX_ORGANIZATIONS_PER_ACCOUNT) {
      throw new StoreError(409, `One account can own up to ${MAX_ORGANIZATIONS_PER_ACCOUNT} businesses. Write to us to add more.`);
    }
    const organizationId = newId("org");
    const brandId = newId("brd");
    const outlet = newOutletValues(organizationId, brandId, outletName, city);
    await tx.insert(s.organizations).values({ id: organizationId, name: businessName, category: input.category, createdAt: toDate(now) });
    await tx.insert(s.brands).values({ id: brandId, organizationId, name: businessName, createdAt: toDate(now) });
    await tx.insert(s.restaurants).values({ ...outlet, createdAt: toDate(now) });
    const memberId = newId("mbr");
    await tx.insert(s.organizationMembers).values({ id: memberId, organizationId, userId: account.id, role: "owner", createdAt: toDate(now) });
    await tx.insert(s.subscriptions).values({
      id: newId("sub"),
      organizationId,
      plan: "growth",
      status: "trialing",
      trialEndsAt: toDate(trialEnd(now)),
      createdAt: toDate(now),
      updatedAt: toDate(now),
    });
    await tx.insert(s.auditLogs).values({
      organizationId,
      restaurantId: outlet.id,
      actorId: memberId,
      actorName: account.name,
      action: "business.created",
      target: businessName,
      createdAt: toDate(now),
    });
    return { organizationId, restaurantId: outlet.id };
  });
}

// Workspaces ---------------------------------------------------------------------------------------------

export interface Workspace {
  organizationId: string;
  organizationName: string;
  role: StaffRole;
  outlets: { id: string; name: string; city: string; status: OutletStatus }[];
}

const inMembership = and(
  eq(s.restaurants.organizationId, s.organizationMembers.organizationId),
  or(isNull(s.organizationMembers.restaurantId), eq(s.organizationMembers.restaurantId, s.restaurants.id)),
);

/** Every business this account belongs to, with the outlets it may open. */
export async function workspacesFor(userId: string): Promise<Workspace[]> {
  const db = await rootDb();
  const rows = await db
    .select({ member: s.organizationMembers, organization: s.organizations, outlet: s.restaurants })
    .from(s.organizationMembers)
    .innerJoin(s.organizations, eq(s.organizations.id, s.organizationMembers.organizationId))
    .innerJoin(s.restaurants, inMembership)
    .where(and(eq(s.organizationMembers.userId, userId), eq(s.organizations.status, "active")))
    .orderBy(asc(s.organizations.createdAt), asc(s.restaurants.createdAt));
  const byOrg = new Map<string, Workspace>();
  for (const { member, organization, outlet } of rows) {
    const existing = byOrg.get(organization.id);
    const entry = { id: outlet.id, name: outlet.name, city: outlet.city, status: outlet.status };
    byOrg.set(organization.id, {
      organizationId: organization.id,
      organizationName: organization.name,
      role: member.role,
      outlets: [...(existing?.outlets ?? []), entry],
    });
  }
  return [...byOrg.values()];
}

/**
 * The account's access to one outlet, or undefined. This is the only place an outlet id from a cookie or a form
 * turns into access, and it always goes through a membership row.
 */
export async function memberStaff(account: Account, restaurantId: string): Promise<StaffUser | undefined> {
  const db = await rootDb();
  const [row] = await db
    .select({ member: s.organizationMembers })
    .from(s.organizationMembers)
    .innerJoin(s.organizations, eq(s.organizations.id, s.organizationMembers.organizationId))
    .innerJoin(s.restaurants, inMembership)
    .where(and(eq(s.organizationMembers.userId, account.id), eq(s.restaurants.id, restaurantId), eq(s.organizations.status, "active")));
  if (!row) return undefined;
  return {
    id: row.member.id,
    organizationId: row.member.organizationId,
    restaurantId,
    name: account.name || account.email,
    phone: "",
    role: row.member.role,
    account: true,
    outletOnly: row.member.restaurantId !== null,
  };
}

/** The campus an organization runs, if it has one. */
export async function siteForOrganization(organizationId: string): Promise<string | undefined> {
  const db = await rootDb();
  const [row] = await db.select({ id: s.cafeteriaSites.id }).from(s.cafeteriaSites).where(eq(s.cafeteriaSites.organizationId, organizationId));
  return row?.id;
}

// Outlet profile and publishing ---------------------------------------------------------------------------

export async function outletProfile(restaurantId: string) {
  const db = await getDb();
  const [row] = await db.select().from(s.restaurants).where(eq(s.restaurants.id, restaurantId));
  if (!row) throw new StoreError(404, "Unknown outlet");
  return {
    name: row.name,
    city: row.city,
    status: row.status,
    phone: row.phone ?? "",
    address: row.address ?? "",
    pinCode: row.pinCode ?? "",
    fssaiLicense: row.fssaiLicense ?? "",
  };
}

export type OutletProfile = Awaited<ReturnType<typeof outletProfile>>;

export async function updateOutletProfile(
  restaurantId: string,
  input: { name: string; city: string; phone?: string; address?: string; pinCode?: string; fssaiLicense?: string },
): Promise<void> {
  const patch = {
    name: text(input.name, "Outlet name", 2, 80),
    city: text(input.city, "City", 2, 60),
    phone: phone(input.phone),
    address: optional(input.address, (v) => v.length >= 5 && v.length <= 200, "Address must be 5 to 200 characters."),
    pinCode: optional(input.pinCode, isValidPin, "PIN code must be 6 digits."),
    fssaiLicense: optional(input.fssaiLicense, isValidFssai, "FSSAI number must be 14 digits."),
  };
  const db = await getDb();
  await db.update(s.restaurants).set(patch).where(eq(s.restaurants.id, restaurantId));
}

export async function outletSetup(restaurantId: string): Promise<OutletSetup> {
  const db = await getDb();
  const [row] = await db.select().from(s.restaurants).where(eq(s.restaurants.id, restaurantId));
  if (!row) throw new StoreError(404, "Unknown outlet");
  const [dishes, tables, team] = [
    await db.select({ n: sql<number>`count(*)::int` }).from(s.menuItems).where(eq(s.menuItems.restaurantId, restaurantId)),
    await db.select({ n: sql<number>`count(*)::int` }).from(s.tables).where(and(eq(s.tables.restaurantId, restaurantId), eq(s.tables.active, true))),
    await db.select({ n: sql<number>`count(*)::int` }).from(s.organizationMembers),
  ];
  return {
    status: row.status,
    hasAddress: !!row.address,
    dishes: dishes[0].n,
    tables: tables[0].n,
    hasUpi: isValidVpa(row.upiVpa),
    teamSize: team[0].n,
  };
}

/** Open or close the outlet for guests. Opening needs the required setup steps. */
export async function setOutletStatus(restaurantId: string, status: OutletStatus): Promise<void> {
  const setup = await outletSetup(restaurantId);
  if (status === "published" && !canPublish(setup)) {
    const missing = setupSteps(setup).filter((x) => x.required && !x.done).map((x) => x.title.toLowerCase());
    throw new StoreError(409, `Finish these first: ${missing.join(", ")}.`);
  }
  const db = await getDb();
  await db.update(s.restaurants).set({ status }).where(eq(s.restaurants.id, restaurantId));
}

// Business, plan and outlets -------------------------------------------------------------------------------

function toSubscription(row: typeof s.subscriptions.$inferSelect): Subscription {
  return { plan: row.plan, status: row.status, trialEndsAt: optMs(row.trialEndsAt), currentPeriodEnd: optMs(row.currentPeriodEnd) };
}

/** Plan of the organization of the open scope. An organization without a row gets no paid features. */
export async function currentSubscription(db: DbOrTx, lock = false): Promise<Subscription> {
  const q = db.select().from(s.subscriptions).where(sql`${s.subscriptions.organizationId} = current_setting('app.organization_id')`);
  const [row] = lock ? await q.for("update") : await q;
  return row ? toSubscription(row) : { plan: "starter", status: "cancelled" };
}

export async function featureOn(db: DbOrTx, feature: Feature, now: number): Promise<boolean> {
  return hasFeature(await currentSubscription(db), feature, now);
}

export async function requireFeature(db: DbOrTx, feature: Feature, now: number, name: string): Promise<void> {
  if (!(await featureOn(db, feature, now))) throw new StoreError(402, `${name} is not part of your current plan. Open Plan to change it.`);
}

export async function businessView(organizationId: string) {
  const db = await getDb();
  const [org] = await db.select().from(s.organizations).where(eq(s.organizations.id, organizationId));
  if (!org) throw new StoreError(404, "Unknown business");
  const outlets = await db.select().from(s.restaurants).orderBy(asc(s.restaurants.createdAt));
  return {
    organization: {
      id: org.id,
      name: org.name,
      legalName: org.legalName ?? "",
      gstin: org.gstin ?? "",
      phone: org.phone ?? "",
      category: org.category,
      isDemo: org.isDemo,
    },
    outlets: outlets.map((o) => ({ id: o.id, name: o.name, city: o.city, status: o.status })),
    subscription: await currentSubscription(db),
  };
}

export type BusinessView = Awaited<ReturnType<typeof businessView>>;

export async function updateBusiness(
  organizationId: string,
  input: { name: string; legalName?: string; gstin?: string; phone?: string },
): Promise<void> {
  const patch = {
    name: text(input.name, "Business name", 2, 80),
    legalName: optional(input.legalName, (v) => v.length <= 120, "Legal name must be at most 120 characters."),
    gstin: optional(input.gstin?.toUpperCase(), isValidGstin, "That GSTIN does not look right. Check it against your certificate."),
    phone: phone(input.phone),
  };
  const db = await getDb();
  await db.update(s.organizations).set(patch).where(eq(s.organizations.id, organizationId));
}

export async function addOutlet(organizationId: string, input: { name: string; city: string }, now = Date.now()): Promise<{ id: string }> {
  const name = text(input.name, "Outlet name", 2, 80);
  const city = text(input.city, "City", 2, 60);
  const db = await getDb();
  // The locked plan row serialises concurrent requests, so the outlet limit cannot be raced past.
  const subscription = await currentSubscription(db, true);
  const existing = await db.select({ id: s.restaurants.id, brandId: s.restaurants.brandId }).from(s.restaurants);
  if (!canAddOutlet(subscription, existing.length, now)) {
    throw new StoreError(402, "Your plan covers one outlet. Pro covers more than one.");
  }
  const outlet = newOutletValues(organizationId, existing[0]?.brandId ?? null, name, city);
  await db.insert(s.restaurants).values({ ...outlet, createdAt: toDate(now) });
  return { id: outlet.id };
}

// Team -------------------------------------------------------------------------------------------------------

export async function teamView(organizationId: string, now = Date.now()) {
  const db = await getDb();
  const members = await db
    .select({ member: s.organizationMembers, user: s.appUsers })
    .from(s.organizationMembers)
    .innerJoin(s.appUsers, eq(s.appUsers.id, s.organizationMembers.userId))
    .where(eq(s.organizationMembers.organizationId, organizationId))
    .orderBy(asc(s.organizationMembers.createdAt));
  const open = await db
    .select()
    .from(s.invitations)
    .where(and(isNull(s.invitations.acceptedAt), isNull(s.invitations.revokedAt), gt(s.invitations.expiresAt, toDate(now))))
    .orderBy(asc(s.invitations.createdAt));
  return {
    members: members.map(({ member, user }) => ({
      id: member.id,
      name: user.name,
      email: user.email,
      role: member.role,
      restaurantId: member.restaurantId ?? undefined,
    })),
    invitations: open.map((i) => ({
      id: i.id,
      email: i.email,
      role: i.role,
      restaurantId: i.restaurantId ?? undefined,
      expiresAt: toMs(i.expiresAt),
    })),
  };
}

export type TeamView = Awaited<ReturnType<typeof teamView>>;

async function outletInOrganization(db: DbOrTx, restaurantId: string | undefined): Promise<string | null> {
  if (!restaurantId) return null;
  const [row] = await db.select({ id: s.restaurants.id }).from(s.restaurants).where(eq(s.restaurants.id, restaurantId));
  if (!row) throw new StoreError(404, "Unknown outlet");
  return row.id;
}

/** Invite someone by email. The link is returned once; only its hash is kept. */
export async function createInvitation(
  organizationId: string,
  actor: StaffUser,
  input: { email: string; role: StaffRole; restaurantId?: string },
  now = Date.now(),
): Promise<{ id: string; token: string }> {
  const email = normalEmail(input.email);
  if (!isValidEmail(email)) throw new StoreError(400, "Enter a valid email address.");
  if (!isStaffRole(input.role)) throw new StoreError(400, "Pick a role.");
  if (!canAssignRole(actor.role, input.role)) throw new StoreError(403, "Only an owner can invite owners and admins.");
  const db = await getDb();
  const restaurantId = await outletInOrganization(db, input.restaurantId);
  const { members, invitations } = await teamView(organizationId, now);
  if (members.some((m) => m.email === email)) throw new StoreError(409, "That person is already on the team.");
  if (invitations.length >= MAX_OPEN_INVITATIONS) throw new StoreError(409, "Too many open invitations. Cancel some first.");
  const replaced = invitations.filter((i) => i.email === email);
  if (replaced.some((i) => !canAssignRole(actor.role, i.role))) throw new StoreError(403, "An owner has already invited that person.");
  // A new link for the same person replaces the old one.
  await db
    .update(s.invitations)
    .set({ revokedAt: toDate(now) })
    .where(and(eq(s.invitations.email, email), isNull(s.invitations.acceptedAt), isNull(s.invitations.revokedAt)));
  const token = newToken();
  const id = newId("inv");
  await db.insert(s.invitations).values({
    id,
    organizationId,
    email,
    role: input.role,
    restaurantId,
    tokenHash: hashToken(token),
    invitedBy: actor.id,
    expiresAt: toDate(now + INVITATION_DAYS * DAY),
    createdAt: toDate(now),
  });
  return { id, token };
}

export async function revokeInvitation(organizationId: string, actor: StaffUser, invitationId: string, now = Date.now()): Promise<void> {
  const db = await getDb();
  const [row] = await db.select().from(s.invitations).where(and(eq(s.invitations.id, invitationId), eq(s.invitations.organizationId, organizationId)));
  if (!row || row.acceptedAt) throw new StoreError(404, "Unknown invitation");
  if (!canAssignRole(actor.role, row.role)) throw new StoreError(403, "Only an owner can cancel that invitation.");
  await db.update(s.invitations).set({ revokedAt: toDate(now) }).where(eq(s.invitations.id, row.id));
}

async function openInvitation(db: DbOrTx, token: string, now: number, lock = false) {
  const invalid = new StoreError(404, "This invitation has expired or was cancelled. Ask for a new one.");
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) throw invalid;
  const q = db
    .select({ invitation: s.invitations, organization: s.organizations })
    .from(s.invitations)
    .innerJoin(s.organizations, eq(s.organizations.id, s.invitations.organizationId))
    .where(eq(s.invitations.tokenHash, hashToken(token)));
  const [row] = lock ? await q.for("update") : await q;
  if (!row || row.invitation.revokedAt || row.invitation.acceptedAt || toMs(row.invitation.expiresAt) <= now) throw invalid;
  if (row.organization.status !== "active") throw invalid;
  return row;
}

export async function invitationByToken(token: string, now = Date.now()) {
  const { invitation, organization } = await openInvitation(await rootDb(), token, now);
  return { organizationName: organization.name, email: invitation.email, role: invitation.role };
}

/**
 * Join the business. The signed-in email must be the invited one and proven, so a leaked link gives nothing away:
 * signing up with someone else's address is not enough.
 */
export async function acceptInvitation(token: string, account: Account, now = Date.now()): Promise<{ restaurantId?: string }> {
  const db = await rootDb();
  return db.transaction(async (tx) => {
    const { invitation } = await openInvitation(tx, token, now, true);
    if (normalEmail(account.email) !== invitation.email) {
      throw new StoreError(403, `This invitation is for ${invitation.email}. Sign in with that email to accept it.`);
    }
    if (!account.emailVerified) throw new StoreError(403, "Confirm that this email is yours first.");
    await saveAccount(tx, account);
    const memberId = newId("mbr");
    const joined = await tx
      .insert(s.organizationMembers)
      .values({
        id: memberId,
        organizationId: invitation.organizationId,
        userId: account.id,
        role: invitation.role,
        restaurantId: invitation.restaurantId,
        createdAt: toDate(now),
      })
      .onConflictDoNothing()
      .returning({ id: s.organizationMembers.id });
    if (joined.length === 0) throw new StoreError(409, "You are already on this team.");
    await tx.update(s.invitations).set({ acceptedAt: toDate(now) }).where(eq(s.invitations.id, invitation.id));
    await tx.insert(s.auditLogs).values({
      organizationId: invitation.organizationId,
      restaurantId: invitation.restaurantId,
      actorId: memberId,
      actorName: account.name || account.email,
      action: "team.joined",
      detail: { role: invitation.role },
      createdAt: toDate(now),
    });
    const [outlet] = await tx
      .select({ id: s.restaurants.id })
      .from(s.restaurants)
      .where(and(eq(s.restaurants.organizationId, invitation.organizationId), invitation.restaurantId ? eq(s.restaurants.id, invitation.restaurantId) : undefined))
      .orderBy(asc(s.restaurants.createdAt))
      .limit(1);
    return { restaurantId: outlet?.id };
  });
}

/** Load a member for a change, with every owner row locked so the last owner cannot be removed by two requests. */
async function memberForChange(db: DbOrTx, organizationId: string, actor: StaffUser, memberId: string) {
  const owners = await db
    .select({ id: s.organizationMembers.id })
    .from(s.organizationMembers)
    .where(and(eq(s.organizationMembers.organizationId, organizationId), eq(s.organizationMembers.role, "owner")))
    .for("update");
  const [member] = await db
    .select()
    .from(s.organizationMembers)
    .where(and(eq(s.organizationMembers.id, memberId), eq(s.organizationMembers.organizationId, organizationId)));
  if (!member) throw new StoreError(404, "Unknown team member");
  if (!canAssignRole(actor.role, member.role)) throw new StoreError(403, "Only an owner can change that person.");
  return { member, lastOwner: member.role === "owner" && owners.length === 1 };
}

/** Links a person handed out stop working when their own access changes or ends. */
async function revokeInvitationsBy(db: DbOrTx, memberId: string, now: number): Promise<void> {
  await db
    .update(s.invitations)
    .set({ revokedAt: toDate(now) })
    .where(and(eq(s.invitations.invitedBy, memberId), isNull(s.invitations.acceptedAt), isNull(s.invitations.revokedAt)));
}

export async function changeMember(
  organizationId: string,
  actor: StaffUser,
  memberId: string,
  input: { role: StaffRole; restaurantId?: string },
  now = Date.now(),
): Promise<void> {
  if (!isStaffRole(input.role)) throw new StoreError(400, "Pick a role.");
  if (!canAssignRole(actor.role, input.role)) throw new StoreError(403, "Only an owner can give that role.");
  const db = await getDb();
  const { member, lastOwner } = await memberForChange(db, organizationId, actor, memberId);
  if (lastOwner && (input.role !== "owner" || input.restaurantId)) throw new StoreError(409, "A business needs at least one owner of every outlet.");
  const restaurantId = await outletInOrganization(db, input.restaurantId);
  await db.update(s.organizationMembers).set({ role: input.role, restaurantId }).where(eq(s.organizationMembers.id, member.id));
  await revokeInvitationsBy(db, member.id, now);
}

export async function removeMember(organizationId: string, actor: StaffUser, memberId: string, now = Date.now()): Promise<void> {
  const db = await getDb();
  const { member, lastOwner } = await memberForChange(db, organizationId, actor, memberId);
  if (lastOwner) throw new StoreError(409, "A business needs at least one owner.");
  await revokeInvitationsBy(db, member.id, now);
  await db.delete(s.organizationMembers).where(eq(s.organizationMembers.id, member.id));
}

/** Record an event for an organization outside an outlet scope, e.g. a sign-in. */
export async function auditOrganization(organizationId: string, actor: { id: string; name: string }, action: string): Promise<void> {
  await withTenant({ organizationId }, () => audit(actor, { action }));
}
