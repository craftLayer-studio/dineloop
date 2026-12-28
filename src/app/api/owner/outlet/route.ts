import { handle, oneOf, optStr, readBody, str } from "@/server/http";
import { asStaff, refuseInDemo } from "@/server/session";
import { setOutletStatus, updateOutletProfile } from "@/server/store";

/** Name, address, phone and licence number of the outlet. */
export async function PATCH(request: Request) {
  return handle(async () => {
    const body = await readBody(request);
    const input = {
      name: str(body, "name", 120),
      city: str(body, "city", 120),
      phone: optStr(body, "phone", 20),
      address: optStr(body, "address", 300),
      pinCode: optStr(body, "pinCode", 10),
      fssaiLicense: optStr(body, "fssaiLicense", 20),
    };
    await asStaff("settings:edit", (staff) => {
      refuseInDemo(staff);
      return updateOutletProfile(staff.restaurantId, input);
    }, { action: "outlet.changed", target: input.name });
    return { ok: true };
  });
}

/** Open the outlet to guests, or take it back to draft. */
export async function POST(request: Request) {
  return handle(async () => {
    const status = oneOf(await readBody(request), "status", ["draft", "published"] as const);
    await asStaff("outlet:manage", (staff) => {
      refuseInDemo(staff);
      return setOutletStatus(staff.restaurantId, status);
    }, {
      action: status === "published" ? "outlet.published" : "outlet.unpublished",
    });
    return { ok: true };
  });
}
