import { sql } from "drizzle-orm";
import { rootDb } from "@/server/db/client";
import { logError } from "@/server/log";

export const dynamic = "force-dynamic";

/** For uptime checks: 200 when the database answers, 503 when it does not. Says nothing else. */
export async function GET() {
  try {
    await (await rootDb()).execute(sql`select 1`);
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    logError("health check failed", err);
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
