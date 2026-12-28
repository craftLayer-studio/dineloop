import { BadRequest, handle, readBody, str } from "@/server/http";
import { asCampus } from "@/server/session";
import { upsertCafeteriaMember } from "@/server/store";

export async function POST(request: Request) {
  return handle(async () => {
    const body = await readBody(request);
    if (typeof body.active !== "boolean") throw new BadRequest("active must be true or false");
    const { active } = body;
    return asCampus("campus:manage", () => upsertCafeteriaMember({
      employeeCode: str(body, "employeeCode", 20),
      displayName: str(body, "displayName", 80),
      groupId: str(body, "groupId", 80),
      active,
    }));
  });
}
