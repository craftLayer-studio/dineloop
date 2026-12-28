import { sql } from "drizzle-orm";
import { rootDb } from "@/server/db/client";
import { logError } from "@/server/log";
import journal from "../../../../drizzle/meta/_journal.json";

export const dynamic = "force-dynamic";

const NEEDED = journal.entries.length;

/**
 * For uptime checks and the deploy workflow: 200 when the database answers and has every migration this build
 * needs, else 503. `migrations` is how many the database has, so a release can be stopped before it goes out.
 */
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const { rows } = await (await rootDb()).execute(sql`select count(*)::int as applied from drizzle.__drizzle_migrations`);
    const migrations = Number(rows[0]?.applied ?? 0);
    const ok = migrations >= NEEDED;
    if (!ok) logError("health check failed", new Error(`The database has ${migrations} of ${NEEDED} migrations`));
    return Response.json({ ok, migrations }, { status: ok ? 200 : 503, headers });
  } catch (err) {
    logError("health check failed", err);
    return Response.json({ ok: false }, { status: 503, headers });
  }
}
