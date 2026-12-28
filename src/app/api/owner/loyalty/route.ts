import { handle } from "@/server/http";
import { requireStaff } from "@/server/session";
import { loyaltySummary } from "@/server/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    const { restaurantId } = await requireStaff("customers:view");
    return loyaltySummary(restaurantId);
  });
}
