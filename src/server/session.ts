/**
 * Who is making this request, and which outlet they are working in. Two ways in:
 * - the demo's phone code, kept in a signed cookie that names a staff member;
 * - an email account (Neon Auth) plus a workspace cookie that names an outlet.
 * Neither cookie grants anything by itself: role and outlet are re-read from the database on every request.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { allows, type Permission } from "@/domain";
import { getAuth } from "@/lib/auth/server";
import {
  audit,
  getStaffUser,
  memberStaff,
  readSession,
  sessionEpoch,
  signSession,
  siteForOrganization,
  StoreError,
  tableForToken,
  withTenant,
  type Account,
  type AuditEntry,
  type StaffUser,
  type TokenTable,
} from "./store";

export const SESSION_COOKIE = "tt_staff";
export const WORKSPACE_COOKIE = "dl_workspace";
const TTL_SECONDS = 12 * 3600;
const WORKSPACE_TTL_SECONDS = 30 * 24 * 3600;

const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production" && !(process.env.APP_URL ?? "").startsWith("http://"),
  path: "/",
  maxAge,
});

/** The signed-in email account, or undefined. */
export async function currentAccount(): Promise<Account | undefined> {
  const { data } = await getAuth().getSession();
  const user = data?.user;
  return user ? { id: user.id, email: user.email, name: user.name || user.email, emailVerified: user.emailVerified === true } : undefined;
}

export async function currentStaff(): Promise<StaffUser | undefined> {
  const jar = await cookies();
  const session = readSession(jar.get(SESSION_COOKIE)?.value);
  if (session) return getStaffUser(session.staffId, session.epoch);
  const outletId = jar.get(WORKSPACE_COOKIE)?.value;
  if (!outletId) return undefined;
  const account = await currentAccount();
  return account ? memberStaff(account, outletId) : undefined;
}

/** For route handlers: the signed-in account, or a 401. */
export async function requireAccount(): Promise<Account> {
  const account = await currentAccount();
  if (!account) throw new StoreError(401, "Please sign in again.");
  return account;
}

/** For route handlers: the signed-in staff member with at least one of these permissions, or a 401/403 StoreError. */
export async function requireStaff(...permissions: [Permission, ...Permission[]]): Promise<StaffUser> {
  const staff = await currentStaff();
  if (!staff) throw new StoreError(401, "Please sign in again.");
  if (!permissions.some((p) => allows(staff, p))) throw new StoreError(403, "Your role cannot do that.");
  return staff;
}

/**
 * Anyone can sign in to the shared demo, so nobody there may change what other visitors rely on: who has access,
 * where money would go, or whether the restaurant is open.
 */
export function refuseInDemo(staff: StaffUser): void {
  if (!staff.account) throw new StoreError(403, "The shared demo keeps this as it is. Start a free trial to change it for your own restaurant.");
}

type Log<T> = AuditEntry | ((result: T) => AuditEntry);

/** Check the permission, run a change for the staff member's outlet and record it, all in one transaction. */
export async function asStaff<T>(permission: Permission, fn: (staff: StaffUser) => Promise<T>, log?: Log<T>): Promise<T> {
  const staff = await requireStaff(permission);
  return withTenant({ restaurantId: staff.restaurantId }, () => runLogged(staff, fn, log));
}

/** The same for a change to the whole business: team, outlets, business details. Refused in the shared demo. */
export async function asOrganization<T>(permission: Permission, fn: (staff: StaffUser) => Promise<T>, log?: Log<T>): Promise<T> {
  const staff = await requireStaff(permission);
  refuseInDemo(staff);
  return withTenant({ organizationId: staff.organizationId }, () => runLogged(staff, fn, log));
}

/** The same for the organization's campus. A business without a campus gets a 404. */
export async function asCampus<T>(permission: Permission, fn: (staff: StaffUser) => Promise<T>): Promise<T> {
  const staff = await requireStaff(permission);
  const siteId = await siteForOrganization(staff.organizationId);
  if (!siteId) throw new StoreError(404, "This business has no campus.");
  return withTenant({ siteId }, () => fn(staff));
}

async function runLogged<T>(staff: StaffUser, fn: (staff: StaffUser) => Promise<T>, log?: Log<T>): Promise<T> {
  const result = await fn(staff);
  if (log) await audit({ id: staff.id, name: staff.name }, typeof log === "function" ? log(result) : log);
  return result;
}

/** For pages: the signed-in staff member, or a redirect to sign in (or to pick a workspace). */
export async function pageStaff(permission: Permission, path: string): Promise<StaffUser> {
  const staff = await currentStaff();
  if (!staff) redirect((await currentAccount()) ? "/app" : `/login?next=${encodeURIComponent(path)}`);
  if (!allows(staff, permission)) redirect(staff.account ? "/app?denied=1" : `/login?denied=${encodeURIComponent(path)}`);
  return staff;
}

/** The table behind a QR token. A draft outlet answers only to its own signed-in staff, so owners can preview it. */
export async function guestTable(token: string): Promise<TokenTable> {
  const table = await tableForToken(token);
  if (!table.open && (await currentStaff())?.restaurantId !== table.restaurantId) {
    throw new StoreError(403, "This restaurant is not taking orders here yet.");
  }
  return table;
}

export async function startSession(staffId: string): Promise<void> {
  const jar = await cookies();
  const token = signSession(staffId, Date.now(), TTL_SECONDS * 1000, await sessionEpoch(staffId));
  jar.set(SESSION_COOKIE, token, cookieOptions(TTL_SECONDS));
}

/** Work in one of the account's outlets. Leaves the demo sign-in, so the two never mix. */
export async function openWorkspace(restaurantId: string): Promise<StaffUser> {
  const staff = await memberStaff(await requireAccount(), restaurantId);
  if (!staff) throw new StoreError(404, "You do not have access to that outlet.");
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.set(WORKSPACE_COOKIE, restaurantId, cookieOptions(WORKSPACE_TTL_SECONDS));
  return staff;
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function closeWorkspace(): Promise<void> {
  const jar = await cookies();
  jar.delete(WORKSPACE_COOKIE);
}
