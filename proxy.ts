import { NextResponse, type NextRequest } from "next/server";
import { getAuth } from "@/lib/auth/server";
import { isForeignWrite } from "@/server/same-origin";

/**
 * Two jobs before a request reaches a route: refuse API writes that come from another website, and send signed-out
 * visitors of the account pages to sign in. Everything else is checked in the route or page itself.
 */
export default function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/")) {
    if (isForeignWrite(request.method, request.headers, process.env.APP_URL)) {
      return NextResponse.json({ error: "This request came from another website, so it was refused." }, { status: 403 });
    }
    return NextResponse.next();
  }
  return getAuth().middleware({ loginUrl: "/auth/sign-in" })(request);
}

export const config = {
  matcher: ["/account", "/account/:path*", "/app/:path*", "/api/:path*"],
};
