import { handle } from "@/server/http";
import { cafeteriaOutletView, freshRead } from "@/server/store";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, ctx: RouteContext<"/api/c/[token]">) {
  const { token } = await ctx.params;
  return handle(() => freshRead(() => cafeteriaOutletView(token)));
}
