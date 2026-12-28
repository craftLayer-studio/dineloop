import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/domain";
import { handle, int, oneOf, readBody, str } from "@/server/http";
import { asStaff } from "@/server/session";
import { collectPayment, rejectPayment } from "@/server/store";

const METHODS = Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[];

/** Floor staff settle one bill share: `confirm` when the money has arrived, `reject` when it has not. */
export async function POST(request: Request, ctx: RouteContext<"/api/staff/tables/[tableId]/payments">) {
  const { tableId } = await ctx.params;
  return handle(async () => {
    const body = await readBody(request);
    const action = oneOf(body, "action", ["confirm", "reject"] as const);
    const sessionId = str(body, "sessionId");
    const index = int(body, "partIndex");
    if (action === "reject") {
      return asStaff("payments:collect", (staff) => rejectPayment(staff.restaurantId, tableId, sessionId, index, staff.id), {
        action: "payment.rejected",
        target: tableId,
        detail: { share: index + 1 },
      });
    }
    const method = oneOf(body, "method", METHODS);
    const amount = int(body, "amount");
    return asStaff(
      "payments:collect",
      (staff) => collectPayment(staff.restaurantId, tableId, sessionId, index, method, Date.now(), staff.id, amount),
      (bill) => ({ action: "payment.confirmed", target: tableId, detail: { share: index + 1, method, amount: bill.parts[index].amount } }),
    );
  });
}
