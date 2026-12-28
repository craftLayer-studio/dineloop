import { handle, int, limit, num, oneOf, optStr, readBody, str } from "@/server/http";
import { payShare } from "@/server/store";
import { guestTable } from "@/server/session";

export async function POST(request: Request, ctx: RouteContext<"/api/t/[token]/bill/pay">) {
  const { token } = await ctx.params;
  return handle(async () => {
    const body = await readBody(request);
    const { tableId } = await guestTable(token);
    await limit(request, "pay", token);
    return payShare(tableId, str(body, "sessionId"), {
      partIndex: num(body, "partIndex"),
      amount: int(body, "amount"),
      method: oneOf(body, "method", ["upi", "card", "cash", "bank_transfer"] as const),
      receiptEmail: optStr(body, "receiptEmail", 254),
    });
  });
}
