import { getAuth } from "@/lib/auth/server";
import type { NextRequest } from "next/server";

/** Protect Neon account pages. Guest QR, cafeteria, and staff OTP screens stay public here. */
export default function proxy(request: NextRequest) {
  return getAuth().middleware({
    loginUrl: "/auth/sign-in",
  })(request);
}

export const config = {
  matcher: ["/account", "/account/:path*"],
};
