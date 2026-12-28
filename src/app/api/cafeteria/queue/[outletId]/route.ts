import { handle } from "@/server/http";
import { asCampus } from "@/server/session";
import { cafeteriaQueue } from "@/server/store";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, ctx: RouteContext<"/api/cafeteria/queue/[outletId]">) {
  const { outletId } = await ctx.params;
  return handle(() => asCampus("campus:operate", () => cafeteriaQueue(outletId)));
}
