import { handle, limit, readBody, str } from "@/server/http";
import { spinForVisit } from "@/server/store";
import { guestTable } from "@/server/session";

/** Spin the reward wheel: once per paid visit; the prize is a coupon for the next visit. */
export async function POST(request: Request, ctx: RouteContext<"/api/t/[token]/spin">) {
  const { token } = await ctx.params;
  return handle(async () => {
    const body = await readBody(request);
    const { tableId } = await guestTable(token);
    await limit(request, "game", token);
    return spinForVisit(tableId, str(body, "sessionId"));
  });
}
