import { homeFor } from "@/domain";
import { handle, readBody, str } from "@/server/http";
import { openWorkspace } from "@/server/session";

/** Switch to an outlet. Membership is checked here and again on every later request. */
export async function POST(request: Request) {
  return handle(async () => {
    const staff = await openWorkspace(str(await readBody(request), "outletId", 80));
    return { home: homeFor(staff.role) };
  });
}
