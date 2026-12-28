import { handle, limit } from "@/server/http";
import { joinTable } from "@/server/store";
import { guestTable } from "@/server/session";

export async function POST(request: Request, ctx: RouteContext<"/api/t/[token]/join">) {
  const { token } = await ctx.params;
  return handle(async () => {
    const { tableId } = await guestTable(token);
    await limit(request, "join", token);
    return { sessionId: (await joinTable(tableId)).id };
  });
}
