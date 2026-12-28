/**
 * Fixed-window rate limits in Postgres, so every Worker instance counts against the same number. Keys are hashed:
 * the table never holds an IP address or phone number in the clear.
 */
import { createHash } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { rootDb, schema as s } from "./db/client";

export interface Limit {
  /** Requests allowed per window. */
  max: number;
  windowMs: number;
}

const CLEANUP_CHANCE = 0.01;

/** Record a hit. Returns the seconds to wait when it is over the limit, otherwise undefined. */
export async function hitLimit(key: string, limit: Limit, now = Date.now()): Promise<number | undefined> {
  const db = await rootDb();
  const at = new Date(now);
  const resetAt = new Date(now + limit.windowMs);
  const expired = sql`${s.rateLimits.resetAt} <= ${at.toISOString()}::timestamptz`;
  const [row] = await db
    .insert(s.rateLimits)
    .values({ key: createHash("sha256").update(key).digest("base64url"), count: 1, resetAt })
    .onConflictDoUpdate({
      target: s.rateLimits.key,
      set: {
        count: sql`case when ${expired} then 1 else ${s.rateLimits.count} + 1 end`,
        resetAt: sql`case when ${expired} then ${resetAt.toISOString()}::timestamptz else ${s.rateLimits.resetAt} end`,
      },
    })
    .returning();
  if (Math.random() < CLEANUP_CHANCE) await db.delete(s.rateLimits).where(lt(s.rateLimits.resetAt, at));
  return row.count > limit.max ? Math.max(1, Math.ceil((row.resetAt.getTime() - now) / 1000)) : undefined;
}

const MINUTE = 60_000;

/** Per visitor and scope. Generous for a table of friends, tight enough to stop scripted spam. */
export const LIMITS = {
  join: { max: 30, windowMs: MINUTE },
  order: { max: 10, windowMs: MINUTE },
  request: { max: 10, windowMs: MINUTE },
  bill: { max: 20, windowMs: MINUTE },
  pay: { max: 20, windowMs: MINUTE },
  review: { max: 5, windowMs: MINUTE },
  customer: { max: 5, windowMs: MINUTE },
  game: { max: 5, windowMs: MINUTE },
  coupon: { max: 10, windowMs: MINUTE },
  // Demo codes only. A room full of people on one Wi-Fi shares an address and a demo number.
  otp: { max: 20, windowMs: 10 * MINUTE },
  account: { max: 10, windowMs: 10 * MINUTE },
  reset: { max: 6, windowMs: 10 * MINUTE },
  invite: { max: 20, windowMs: 60 * MINUTE },
} satisfies Record<string, Limit>;
