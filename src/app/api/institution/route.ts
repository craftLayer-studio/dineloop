import { handle } from "@/server/http";
import { requireStaff } from "@/server/session";
import { freshRead, institutionReport } from "@/server/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    await requireStaff("owner:view");
    return freshRead(() => institutionReport());
  });
}
