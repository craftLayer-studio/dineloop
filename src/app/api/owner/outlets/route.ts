import { handle, readBody, str } from "@/server/http";
import { asOrganization } from "@/server/session";
import { addOutlet } from "@/server/store";

export async function POST(request: Request) {
  return handle(async () => {
    const body = await readBody(request);
    const input = { name: str(body, "name", 120), city: str(body, "city", 120) };
    return asOrganization("outlet:manage", (staff) => addOutlet(staff.organizationId, input), { action: "outlet.added", target: input.name });
  });
}
