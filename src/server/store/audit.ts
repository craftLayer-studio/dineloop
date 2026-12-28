/** Append-only record of who changed what. Rows are written in the same transaction as the change they describe. */
import { desc, eq, sql } from "drizzle-orm";
import { getDb, schema as s } from "../db/client";
import { toMs } from "./repo";

export interface AuditEntry {
  /** Dotted name such as "menu.dish_added". */
  action: string;
  target?: string;
  /** Plain facts about the change. Never phone numbers, emails of guests, tokens or codes. */
  detail?: Record<string, string | number | boolean | null>;
}

export interface Actor {
  id: string;
  name: string;
}

/** Record a change for the organization of the open tenant scope. */
export async function audit(actor: Actor, entry: AuditEntry, now = Date.now()): Promise<void> {
  const db = await getDb();
  await db.insert(s.auditLogs).values({
    organizationId: sql`current_setting('app.organization_id')`,
    restaurantId: sql`nullif(current_setting('app.restaurant_id', true), '')`,
    actorId: actor.id,
    actorName: actor.name,
    action: entry.action,
    target: entry.target ?? null,
    detail: entry.detail ?? null,
    createdAt: new Date(now),
  });
}

export async function listAudit(organizationId: string, limit = 100) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(s.auditLogs)
    .where(eq(s.auditLogs.organizationId, organizationId))
    .orderBy(desc(s.auditLogs.id))
    .limit(limit);
  return rows.map((r) => ({
    id: r.id,
    at: toMs(r.createdAt),
    actor: r.actorName,
    action: r.action,
    target: r.target ?? undefined,
    detail: r.detail ?? undefined,
    restaurantId: r.restaurantId ?? undefined,
  }));
}

export type AuditRow = Awaited<ReturnType<typeof listAudit>>[number];
