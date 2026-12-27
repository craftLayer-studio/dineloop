import { handle, oneOf, readBody } from "@/server/http";
import { requireStaff } from "@/server/session";
import { setCafeteriaOrderStatus } from "@/server/store";

export async function POST(request: Request, ctx: RouteContext<"/api/cafeteria/orders/[orderId]/status">) {
  const { orderId } = await ctx.params;
  return handle(async () => {
    await requireStaff("kitchen:view");
    const body = await readBody(request);
    const to = oneOf(body, "to", ["accepted", "preparing", "ready", "collected", "cancelled"] as const);
    return setCafeteriaOrderStatus(orderId, to);
  });
}
