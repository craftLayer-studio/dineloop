import { handle } from "@/server/http";
import { requireStaff } from "@/server/session";
import { cafeteriaQueue, freshRead } from "@/server/store";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, ctx: RouteContext<"/api/cafeteria/queue/[outletId]">) {
  const { outletId } = await ctx.params;
  return handle(async () => {
    await requireStaff("kitchen:view");
    return freshRead(() => cafeteriaQueue(outletId));
  });
}
