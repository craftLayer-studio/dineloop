import { BadRequest, handle, readBody } from "@/server/http";
import { asCampus } from "@/server/session";
import { setCafeteriaOutletActive } from "@/server/store";

type Ctx = RouteContext<"/api/institution/outlets/[outletId]">;

export async function PATCH(request: Request, ctx: Ctx) {
  const { outletId } = await ctx.params;
  return handle(async () => {
    const body = await readBody(request);
    if (typeof body.active !== "boolean") throw new BadRequest("active must be true or false");
    const { active } = body;
    return asCampus("campus:manage", () => setCafeteriaOutletActive(outletId, active));
  });
}
