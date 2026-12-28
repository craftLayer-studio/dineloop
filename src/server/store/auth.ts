/**
 * Phone sign-in for the demo restaurant's made-up staff. Codes are stored hashed, expire after 5 minutes and
 * allow 5 attempts, and the code is returned so the login screen can show it. Showing a code proves nothing about
 * who holds the phone, so this path only ever signs in to a demo restaurant. Real teams use email accounts
 * (see organizations.ts) until an SMS provider is connected.
 */
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { and, desc, eq, gt, isNull, lt, sql } from "drizzle-orm";
import { normalizeIndianMobile, type StaffRole } from "@/domain";
import { getDb, rootDb, schema as s, type DbOrTx } from "../db/client";
import { StoreError } from "./errors";
import { newId, toDate } from "./repo";

export const OTP_TTL_MS = 5 * 60_000;
export const OTP_MAX_ATTEMPTS = 5;

export interface StaffUser {
  /** Phone staff id, or the membership id of an email account. */
  id: string;
  organizationId: string;
  restaurantId: string;
  name: string;
  phone: string;
  role: StaffRole;
  /** Signed in with an email account rather than the demo phone code. */
  account?: boolean;
  /** Membership limited to this outlet: no say over the business around it. */
  outletOnly?: boolean;
}

const MIN_SECRET_LENGTH = 16;

export function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (value && value.length >= MIN_SECRET_LENGTH) return value;
  if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET must be set to at least 16 characters.");
  const g = globalThis as unknown as { __tabletapSecretWarned?: boolean };
  if (!g.__tabletapSecretWarned && !process.env.VITEST) {
    console.warn("[auth] SESSION_SECRET is not set; using an insecure development secret.");
    g.__tabletapSecretWarned = true;
  }
  return "tabletap-dev-secret-do-not-use-in-production";
}

const hashCode = (phone: string, code: string) => createHmac("sha256", secret()).update(`${phone}:${code}`).digest("hex");

export function demoOtpEnabled(): boolean {
  return process.env.DEMO_OTP !== "off";
}

/** Active staff of a demo restaurant with this phone number. */
async function demoStaff(db: DbOrTx, phone: string): Promise<StaffUser | undefined> {
  const [row] = await db
    .select({ staff: s.staffUsers, organizationId: s.restaurants.organizationId })
    .from(s.staffUsers)
    .innerJoin(s.restaurants, eq(s.restaurants.id, s.staffUsers.restaurantId))
    .where(and(eq(s.staffUsers.phone, phone), eq(s.staffUsers.active, true), eq(s.restaurants.isDemo, true)))
    .limit(1);
  return row && toStaffUser(row.staff, row.organizationId);
}

function toStaffUser(row: typeof s.staffUsers.$inferSelect, organizationId: string | null): StaffUser {
  return {
    id: row.id,
    organizationId: organizationId ?? "",
    restaurantId: row.restaurantId,
    name: row.name,
    phone: row.phone,
    role: row.role,
  };
}

/**
 * Start a sign-in. Always answers the same way whether or not the number belongs to staff, so the endpoint
 * does not reveal who works where; `demoCode` is only present for a demo number.
 */
export async function requestOtp(phoneInput: string, now = Date.now()): Promise<{ phone: string; demoCode?: string }> {
  const phone = normalizeIndianMobile(phoneInput);
  if (!phone) throw new StoreError(400, "Enter a 10-digit Indian mobile number.");
  const db = await rootDb();
  if (!demoOtpEnabled() || !(await demoStaff(db, phone))) return { phone };
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.insert(s.otpChallenges).values({
    id: newId("otp"),
    phone,
    codeHash: hashCode(phone, code),
    expiresAt: toDate(now + OTP_TTL_MS),
    createdAt: toDate(now),
  });
  return { phone, demoCode: code };
}

/** Check a code and return the staff member it signs in. */
export async function verifyOtp(phoneInput: string, code: string, now = Date.now()): Promise<StaffUser> {
  const phone = normalizeIndianMobile(phoneInput);
  if (!phone || !/^\d{6}$/.test(code)) throw new StoreError(400, "Enter the 6-digit code.");
  const db = await rootDb();
  const invalid = new StoreError(401, "That code is wrong or has expired. Ask for a new one.");
  const [latest] = await db
    .select({ id: s.otpChallenges.id })
    .from(s.otpChallenges)
    .where(
      and(eq(s.otpChallenges.phone, phone), isNull(s.otpChallenges.consumedAt), gt(s.otpChallenges.expiresAt, toDate(now))),
    )
    .orderBy(desc(s.otpChallenges.createdAt))
    .limit(1);
  if (!latest) throw invalid;
  // Count the attempt before looking at the code, in one statement, so parallel guesses cannot share an attempt.
  const [challenge] = await db
    .update(s.otpChallenges)
    .set({ attempts: sql`${s.otpChallenges.attempts} + 1` })
    .where(and(eq(s.otpChallenges.id, latest.id), lt(s.otpChallenges.attempts, OTP_MAX_ATTEMPTS)))
    .returning();
  if (!challenge) throw invalid;
  const expected = Buffer.from(challenge.codeHash, "hex");
  const given = Buffer.from(hashCode(phone, code), "hex");
  if (!timingSafeEqual(expected, given)) throw invalid;
  const consumed = await db
    .update(s.otpChallenges)
    .set({ consumedAt: toDate(now) })
    .where(and(eq(s.otpChallenges.id, challenge.id), isNull(s.otpChallenges.consumedAt)))
    .returning({ id: s.otpChallenges.id });
  const staff = consumed.length ? await demoStaff(db, phone) : undefined;
  if (!staff) throw invalid;
  return staff;
}

/** Load an active staff member by id (each request re-checks, so a removed account stops working at once). */
export async function getStaffUser(staffId: string, epoch?: number): Promise<StaffUser | undefined> {
  const db = await rootDb();
  const [row] = await db
    .select({ staff: s.staffUsers, organizationId: s.restaurants.organizationId })
    .from(s.staffUsers)
    .innerJoin(s.restaurants, eq(s.restaurants.id, s.staffUsers.restaurantId))
    .where(and(eq(s.staffUsers.id, staffId), eq(s.staffUsers.active, true)));
  if (!row || (epoch !== undefined && row.staff.sessionEpoch !== epoch)) return undefined;
  return toStaffUser(row.staff, row.organizationId);
}

/** Current session epoch, written into new cookies. */
export async function sessionEpoch(staffId: string): Promise<number> {
  const db = await rootDb();
  const [row] = await db.select({ epoch: s.staffUsers.sessionEpoch }).from(s.staffUsers).where(eq(s.staffUsers.id, staffId));
  return row?.epoch ?? 0;
}

/** Sign the staff member out on every device. */
export async function revokeSessions(staffId: string): Promise<void> {
  const db = await rootDb();
  await db
    .update(s.staffUsers)
    .set({ sessionEpoch: sql`${s.staffUsers.sessionEpoch} + 1` })
    .where(eq(s.staffUsers.id, staffId));
}

export async function listStaff(restaurantId: string): Promise<StaffUser[]> {
  const db = await getDb();
  const rows = await db.select().from(s.staffUsers).where(eq(s.staffUsers.restaurantId, restaurantId));
  return rows.map((r) => toStaffUser(r, null));
}

/** Signed session token: base64url(JSON payload) + "." + HMAC. */
export function signSession(staffId: string, now = Date.now(), ttlMs = 12 * 3600_000, epoch = 0): string {
  const payload = Buffer.from(JSON.stringify({ sid: staffId, ep: epoch, exp: now + ttlMs })).toString("base64url");
  const mac = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${mac}`;
}

export function verifySession(token: string | undefined, now = Date.now()): string | undefined {
  return readSession(token, now)?.staffId;
}

export function readSession(token: string | undefined, now = Date.now()): { staffId: string; epoch: number } | undefined {
  if (!token) return undefined;
  const [payload, mac] = token.split(".");
  if (!payload || !mac) return undefined;
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return undefined;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { sid?: unknown; ep?: unknown; exp?: unknown };
    if (typeof data.sid !== "string" || typeof data.exp !== "number" || data.exp < now) return undefined;
    return { staffId: data.sid, epoch: typeof data.ep === "number" ? data.ep : 0 };
  } catch {
    return undefined;
  }
}
