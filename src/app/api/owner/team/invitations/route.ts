import { STAFF_ROLES } from "@/domain";
import { appUrl } from "@/server/app-url";
import { handle, limitSubject, oneOf, optStr, readBody, str } from "@/server/http";
import { asOrganization, requireStaff } from "@/server/session";
import { createInvitation } from "@/server/store";

/** Create an invitation link. No email is sent: the owner shares the link. It is shown once. */
export async function POST(request: Request) {
  return handle(async () => {
    const { organizationId } = await requireStaff("staff:manage");
    await limitSubject("invite", organizationId);
    const body = await readBody(request);
    const input = { email: str(body, "email", 254), role: oneOf(body, "role", STAFF_ROLES), restaurantId: optStr(body, "restaurantId", 80) };
    const { id, token } = await asOrganization("staff:manage", (staff) => createInvitation(staff.organizationId, staff, input), {
      action: "team.invited",
      detail: { role: input.role },
    });
    return { id, link: `${await appUrl()}/invite/${token}` };
  });
}
