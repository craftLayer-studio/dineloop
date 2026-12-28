import { handle } from "@/server/http";
import { asOrganization } from "@/server/session";
import { revokeInvitation } from "@/server/store";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/owner/team/invitations/[invitationId]">) {
  const { invitationId } = await ctx.params;
  return handle(async () => {
    await asOrganization("staff:manage", (staff) => revokeInvitation(staff.organizationId, staff, invitationId), { action: "team.invitation_cancelled" });
    return { ok: true };
  });
}
