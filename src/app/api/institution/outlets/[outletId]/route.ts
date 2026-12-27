import { BadRequest, handle, readBody } from "@/server/http";
import { requireStaff } from "@/server/session";
import { setCafeteriaOutletActive } from "@/server/store";

type Ctx = RouteContext<"/api/institution/outlets/[outletId]">;

export async function PATCH(request: Request, ctx: Ctx) {
  const { outletId } = await ctx.params;
  return handle(async () => {
    await requireStaff("owner:view");
    const body = await readBody(request);
    if (typeof body.active !== "boolean") throw new BadRequest("active must be true or false");
    return setCafeteriaOutletActive(outletId, body.active);
  });
}
