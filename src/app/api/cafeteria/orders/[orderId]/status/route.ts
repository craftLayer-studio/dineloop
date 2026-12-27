import { handle, oneOf, readBody } from "@/server/http";
import { requireStaff } from "@/server/session";
import { setCafeteriaOrderStatus, StoreError } from "@/server/store";

export async function POST(request: Request, ctx: RouteContext<"/api/cafeteria/orders/[orderId]/status">) {
  const { orderId } = await ctx.params;
  return handle(async () => {
    await requireStaff("kitchen:view");
    const body = await readBody(request);
    const to = oneOf(body, "to", ["accepted", "preparing", "ready", "collected", "cancelled"] as const);
    const confirmPayment = body.confirmPayment;
    if (confirmPayment !== undefined && typeof confirmPayment !== "boolean") {
      throw new StoreError(400, "confirmPayment must be a boolean");
    }
    return setCafeteriaOrderStatus(orderId, to, Date.now(), { confirmCounterPayment: confirmPayment === true });
  });
}
