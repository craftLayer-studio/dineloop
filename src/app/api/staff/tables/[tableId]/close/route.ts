import { handle, readBody, str } from "@/server/http";
import { asStaff } from "@/server/session";
import { closeVisit } from "@/server/store";

/** Floor staff free a table whose bill was not paid in full. The unpaid amount goes into the activity log. */
export async function POST(request: Request, ctx: RouteContext<"/api/staff/tables/[tableId]/close">) {
  const { tableId } = await ctx.params;
  return handle(async () => {
    const sessionId = str(await readBody(request), "sessionId");
    return asStaff(
      "payments:collect",
      (staff) => closeVisit(staff.restaurantId, tableId, sessionId, Date.now(), staff.id),
      ({ label, unpaid }) => ({ action: "table.closed", target: label, detail: { unpaid } }),
    );
  });
}
