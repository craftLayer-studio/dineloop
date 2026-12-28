import { NextResponse, type NextRequest } from "next/server";
import { isForeignWrite } from "@/server/same-origin";

/**
 * Refuse API writes that come from another website. Who may do what is checked in each route and page.
 *
 * This is `middleware.ts` and not `proxy.ts` because OpenNext runs only the edge version on Workers without calling
 * it experimental. It must sit next to `app`: a copy in the project root is silently left out of the build.
 */
export default function middleware(request: NextRequest) {
  if (isForeignWrite(request.method, request.headers, process.env.APP_URL)) {
    return NextResponse.json({ error: "This request came from another website, so it was refused." }, { status: 403 });
  }
  return NextResponse.next();
}

export const config = { matcher: ["/api/:path*"] };
