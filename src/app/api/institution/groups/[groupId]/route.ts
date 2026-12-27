import { BadRequest, handle, int, oneOf, readBody } from "@/server/http";
import { requireStaff } from "@/server/session";
import { updateEntitlementGroup } from "@/server/store";

type Ctx = RouteContext<"/api/institution/groups/[groupId]">;

export async function PATCH(request: Request, ctx: Ctx) {
  const { groupId } = await ctx.params;
  return handle(async () => {
    await requireStaff("owner:view");
    const body = await readBody(request);
    const cap = body.dailyCapPaise;
    if (cap !== null && (typeof cap !== "number" || !Number.isInteger(cap))) {
      throw new BadRequest("dailyCapPaise must be null or a whole number of paise");
    }
    return updateEntitlementGroup(groupId, {
      kind: oneOf(body, "kind", ["full", "part", "none"] as const),
      percentCovered: int(body, "percentCovered"),
      dailyCapPaise: cap as number | null,
    });
  });
}
