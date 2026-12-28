import { handle } from "@/server/http";
import { asStaff, refuseInDemo } from "@/server/session";
import { removeTable } from "@/server/store";

/** Take a table off the floor. Past visits and bills stay in the reports. */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/owner/tables/[tableId]">) {
  const { tableId } = await ctx.params;
  return handle(() =>
    asStaff(
      "tables:manage",
      (staff) => {
        refuseInDemo(staff);
        return removeTable(staff.restaurantId, tableId);
      },
      (t) => ({ action: "table.removed", target: t.label }),
    ),
  );
}
