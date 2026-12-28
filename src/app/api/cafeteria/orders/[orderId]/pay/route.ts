import { handle } from "@/server/http";
import { asCampus } from "@/server/session";
import { confirmCafeteriaCounterPayment } from "@/server/store";

export async function POST(_request: Request, ctx: RouteContext<"/api/cafeteria/orders/[orderId]/pay">) {
  const { orderId } = await ctx.params;
  return handle(() => asCampus("payments:collect", () => confirmCafeteriaCounterPayment(orderId)));
}
