import { handle } from "@/server/http";
import { asCampus } from "@/server/session";
import { institutionReport } from "@/server/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(() => asCampus("campus:manage", () => institutionReport()));
}
