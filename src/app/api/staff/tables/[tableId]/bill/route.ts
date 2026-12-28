import { handle, readBody, str } from "@/server/http";
import { requireStaff } from "@/server/session";
import { staffBill } from "@/server/store";

/** Floor staff make the bill of a table, for guests who ask out loud. */
export async function POST(request: Request, ctx: RouteContext<"/api/staff/tables/[tableId]/bill">) {
  const { tableId } = await ctx.params;
  return handle(async () => {
    const sessionId = str(await readBody(request), "sessionId");
    return staffBill((await requireStaff("payments:collect")).restaurantId, tableId, sessionId);
  });
}
