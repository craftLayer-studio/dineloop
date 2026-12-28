import { handle } from "@/server/http";
import { cafeteriaSiteView } from "@/server/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(() => cafeteriaSiteView());
}
