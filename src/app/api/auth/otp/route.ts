import { handle, limit, readBody, str } from "@/server/http";
import { logError } from "@/server/log";
import { DEMO_STAFF } from "@/server/seed";
import { refreshIdleDemo, requestOtp } from "@/server/store";

/** Send a sign-in code. In demo mode the code comes back in the response so the screen can show it. */
export async function POST(request: Request) {
  return handle(async () => {
    const body = await readBody(request);
    const phone = str(body, "phone", 20);
    await limit(request, "otp", phone);
    if (DEMO_STAFF.some((u) => u.phone === phone)) await refreshIdleDemo().catch((err: unknown) => logError("demo refresh failed", err));
    const { demoCode } = await requestOtp(phone);
    return { sent: true, demoCode };
  });
}
