import { BadRequest, handle, readBody } from "@/server/http";
import { requireStaff } from "@/server/session";
import { updateOwnerSettings } from "@/server/store";

export async function PATCH(request: Request) {
  return handle(async () => {
    const staff = await requireStaff("settings:edit");
    const body = await readBody(request);
    const url = body.googleReviewUrl;
    if (url !== null && url !== undefined && typeof url !== "string") throw new BadRequest("googleReviewUrl must be text");

    const tax = body.taxPercent;
    if (tax !== undefined && typeof tax !== "number") throw new BadRequest("taxPercent must be a number");

    const vpa = body.upiVpa;
    if (vpa !== undefined && typeof vpa !== "string") throw new BadRequest("upiVpa must be text");

    await updateOwnerSettings(staff.restaurantId, {
      googleReviewUrl: url as string | null | undefined,
      taxPercent: tax as number | undefined,
      upiVpa: vpa as string | undefined,
    });
    return { ok: true };
  });
}
