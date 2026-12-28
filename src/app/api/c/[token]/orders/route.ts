import { handle, limit, readBody, str } from "@/server/http";
import { parseCafeteriaCart } from "@/server/parse-cafeteria";
import { outletByToken, placeCafeteriaOrder } from "@/server/store";

export async function POST(request: Request, ctx: RouteContext<"/api/c/[token]/orders">) {
  const { token } = await ctx.params;
  return handle(async () => {
    await outletByToken(token); // a made-up code stops here, before anything is counted for it
    await limit(request, "order", token);
    const body = await readBody(request);
    return placeCafeteriaOrder(token, str(body, "employeeCode", 32), parseCafeteriaCart(body.cart));
  });
}
