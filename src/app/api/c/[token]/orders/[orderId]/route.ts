import { handle } from "@/server/http";
import { cafeteriaOrderForToken } from "@/server/store";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, ctx: RouteContext<"/api/c/[token]/orders/[orderId]">) {
  const { token, orderId } = await ctx.params;
  return handle(() => cafeteriaOrderForToken(token, orderId));
}
