import { BadRequest, handle, readBody } from "@/server/http";
import { asStaff, refuseInDemo } from "@/server/session";
import { getRestaurant, updateOwnerSettings, type StaffUser } from "@/server/store";

export async function PATCH(request: Request) {
  return handle(async () => {
    const body = await readBody(request);
    const url = body.googleReviewUrl;
    if (url !== null && url !== undefined && typeof url !== "string") throw new BadRequest("googleReviewUrl must be text");

    const tax = body.taxPercent;
    if (tax !== undefined && typeof tax !== "number") throw new BadRequest("taxPercent must be a number");

    const vpa = body.upiVpa;
    if (vpa !== undefined && typeof vpa !== "string") throw new BadRequest("upiVpa must be text");

    const input = { googleReviewUrl: url, taxPercent: tax, upiVpa: vpa };
    const change = async (staff: StaffUser) => {
      // The demo's UPI ID and review link stay put: a visitor could otherwise point the next one at their own.
      const { upiVpa, googleReviewUrl } = await getRestaurant(staff.restaurantId);
      const redirects = (vpa !== undefined && vpa !== upiVpa) || (url !== undefined && (url || undefined) !== googleReviewUrl);
      if (redirects) refuseInDemo(staff);
      return updateOwnerSettings(staff.restaurantId, input);
    };
    await asStaff("settings:edit", change, {
      action: "settings.changed",
      detail: { fields: Object.entries(input).filter(([, v]) => v !== undefined).map(([k]) => k).join(", ") },
    });
    return { ok: true };
  });
}
