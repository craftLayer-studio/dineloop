import { auth } from "@/lib/auth/server";

/** Protect Neon account pages. Guest QR, cafeteria, and staff OTP screens stay public here. */
export default auth.middleware({
  loginUrl: "/auth/sign-in",
});

export const config = {
  matcher: ["/account", "/account/:path*"],
};
