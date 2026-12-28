import { handle, limit, readBody, str } from "@/server/http";
import { parseCafeteriaCart } from "@/server/parse-cafeteria";
import { quoteCafeteriaOrder } from "@/server/store";

export async function POST(request: Request, ctx: RouteContext<"/api/c/[token]/quote">) {
  const { token } = await ctx.params;
  return handle(async () => {
    await limit(request, "bill", token);
    const body = await readBody(request);
    return quoteCafeteriaOrder(token, str(body, "employeeCode", 32), parseCafeteriaCart(body.cart));
  });
}
