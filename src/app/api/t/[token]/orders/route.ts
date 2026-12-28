import { handle, limit, readBody, str } from "@/server/http";
import { parseCart } from "@/server/parse";
import { placeOrder } from "@/server/store";
import { guestTable } from "@/server/session";

export async function POST(request: Request, ctx: RouteContext<"/api/t/[token]/orders">) {
  const { token } = await ctx.params;
  return handle(async () => {
    const body = await readBody(request);
    const { tableId } = await guestTable(token);
    await limit(request, "order", token);
    return placeOrder(tableId, str(body, "sessionId"), parseCart(body.cart));
  });
}
