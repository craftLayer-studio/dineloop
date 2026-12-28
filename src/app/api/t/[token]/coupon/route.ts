import { handle, limit, readBody, str } from "@/server/http";
import { applyCoupon } from "@/server/store";
import { guestTable } from "@/server/session";

export async function POST(request: Request, ctx: RouteContext<"/api/t/[token]/coupon">) {
  const { token } = await ctx.params;
  return handle(async () => {
    const body = await readBody(request);
    const { tableId } = await guestTable(token);
    await limit(request, "coupon", token);
    return applyCoupon(tableId, str(body, "sessionId"), str(body, "code", 20));
  });
}
