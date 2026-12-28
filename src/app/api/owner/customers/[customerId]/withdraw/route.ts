import { handle, oneOf, readBody } from "@/server/http";
import { asStaff } from "@/server/session";
import { withdrawConsent } from "@/server/store";

/** Record that a customer withdrew consent (replied STOP or asked in person). Staff type it in, so that is the channel on record. */
export async function POST(request: Request, ctx: RouteContext<"/api/owner/customers/[customerId]/withdraw">) {
  const { customerId } = await ctx.params;
  return handle(async () => {
    const purpose = oneOf(await readBody(request), "purpose", ["service", "marketing"] as const);
    await asStaff("customers:view", (staff) => withdrawConsent(staff.restaurantId, customerId, purpose, "staff"), {
      action: "customer.consent_withdrawn",
      target: customerId,
      detail: { purpose },
    });
    return { ok: true };
  });
}
