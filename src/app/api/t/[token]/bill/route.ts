import { handle, limit, num, readBody, str } from "@/server/http";
import { prepareBill } from "@/server/store";
import { guestTable } from "@/server/session";

export async function POST(request: Request, ctx: RouteContext<"/api/t/[token]/bill">) {
  const { token } = await ctx.params;
  return handle(async () => {
    const body = await readBody(request);
    const { tableId } = await guestTable(token);
    await limit(request, "bill", token);
    return prepareBill(tableId, str(body, "sessionId"), {
      tipPercent: num(body, "tipPercent"),
      splitCount: num(body, "splitCount"),
    });
  });
}
