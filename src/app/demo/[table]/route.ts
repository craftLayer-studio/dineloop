import { DEMO_RESTAURANT } from "@/server/seed";
import { logError } from "@/server/log";
import { listTablesWithTokens, refreshIdleDemo } from "@/server/store";

export const dynamic = "force-dynamic";

/** Stable link to a demo table, such as /demo/T1. Its QR token can change; this link does not. */
export async function GET(request: Request, ctx: RouteContext<"/demo/[table]">) {
  const { table } = await ctx.params;
  await refreshIdleDemo().catch((err: unknown) => logError("demo refresh failed", err));
  const tables = await listTablesWithTokens(DEMO_RESTAURANT.id).catch(() => []);
  const match = tables.find((t) => t.label.toLowerCase() === table.toLowerCase());
  return Response.redirect(new URL(match ? `/t/${match.qrToken}` : "/demo", process.env.APP_URL || request.url), 307);
}
