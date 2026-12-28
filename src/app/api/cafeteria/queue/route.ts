import { handle } from "@/server/http";
import { asCampus } from "@/server/session";
import { campusCounters } from "@/server/store";

export const dynamic = "force-dynamic";

/** Counters of the signed-in person's own campus, paused ones included: their open tokens still need serving. */
export async function GET() {
  return handle(async () => ({ outlets: await asCampus("campus:operate", () => campusCounters()), now: Date.now() }));
}
