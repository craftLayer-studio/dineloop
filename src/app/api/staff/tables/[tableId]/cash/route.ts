import { handle, int, readBody, str } from "@/server/http";
import { requireStaff } from "@/server/session";
import { collectCash } from "@/server/store";

/** Floor staff mark one unpaid bill share as collected in cash. */
export async function POST(request: Request, ctx: RouteContext<"/api/staff/tables/[tableId]/cash">) {
  const { tableId } = await ctx.params;
  return handle(async () => {
    const staff = await requireStaff("payments:collect");
    const body = await readBody(request);
    return collectCash(staff.restaurantId, tableId, str(body, "sessionId"), int(body, "partIndex"), Date.now(), staff.id);
  });
}
