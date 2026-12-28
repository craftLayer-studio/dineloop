import { handle } from "@/server/http";
import { asStaff, refuseInDemo } from "@/server/session";
import { rotateTableToken } from "@/server/store";

/** Issue a new QR token for a table; the old printed code stops working. */
export async function POST(_request: Request, ctx: RouteContext<"/api/owner/tables/[tableId]/rotate">) {
  const { tableId } = await ctx.params;
  return handle(async () => {
    const rotate = (staff: Parameters<typeof refuseInDemo>[0]) => {
      refuseInDemo(staff);
      return rotateTableToken(staff.restaurantId, tableId);
    };
    await asStaff("tables:manage", rotate, { action: "table.code_replaced", target: tableId });
    return { ok: true };
  });
}
