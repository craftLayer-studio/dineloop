import { STAFF_ROLES } from "@/domain";
import { handle, oneOf, optStr, readBody } from "@/server/http";
import { asOrganization } from "@/server/session";
import { changeMember, removeMember } from "@/server/store";

type Ctx = RouteContext<"/api/owner/team/members/[memberId]">;

export async function PATCH(request: Request, ctx: Ctx) {
  const { memberId } = await ctx.params;
  return handle(async () => {
    const body = await readBody(request);
    const input = { role: oneOf(body, "role", STAFF_ROLES), restaurantId: optStr(body, "restaurantId", 80) };
    await asOrganization("staff:manage", (staff) => changeMember(staff.organizationId, staff, memberId, input), {
      action: "team.role_changed",
      target: memberId,
      detail: { role: input.role },
    });
    return { ok: true };
  });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const { memberId } = await ctx.params;
  return handle(async () => {
    await asOrganization("staff:manage", (staff) => removeMember(staff.organizationId, staff, memberId), { action: "team.removed", target: memberId });
    return { ok: true };
  });
}
