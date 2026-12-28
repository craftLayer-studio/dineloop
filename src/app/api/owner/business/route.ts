import { handle, optStr, readBody, str } from "@/server/http";
import { asOrganization } from "@/server/session";
import { updateBusiness } from "@/server/store";

export async function PATCH(request: Request) {
  return handle(async () => {
    const body = await readBody(request);
    const input = {
      name: str(body, "name", 120),
      legalName: optStr(body, "legalName", 200),
      gstin: optStr(body, "gstin", 20),
      phone: optStr(body, "phone", 20),
    };
    await asOrganization("outlet:manage", (staff) => updateBusiness(staff.organizationId, input), { action: "business.changed", target: input.name });
    return { ok: true };
  });
}
