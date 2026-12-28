import { handle, limit, oneOf, readBody, str } from "@/server/http";
import { createRequest } from "@/server/store";
import { guestTable } from "@/server/session";

export async function POST(request: Request, ctx: RouteContext<"/api/t/[token]/requests">) {
  const { token } = await ctx.params;
  return handle(async () => {
    const body = await readBody(request);
    const { tableId } = await guestTable(token);
    await limit(request, "request", token);
    return createRequest(tableId, str(body, "sessionId"), oneOf(body, "kind", ["waiter", "bill"] as const));
  });
}
