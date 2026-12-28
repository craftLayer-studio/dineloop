import { handle } from "@/server/http";
import { requireStaff } from "@/server/session";
import { dailyTakings, growthSummary, ownerView, withTenant } from "@/server/store";

const CHART_DAYS = 7;

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => {
    const { restaurantId } = await requireStaff("owner:view");
    // One scope, one connection: three separate ones would open three transactions for a single poll.
    return withTenant({ restaurantId }, async () => ({
      ...(await ownerView(restaurantId)),
      growth: await growthSummary(restaurantId),
      week: await dailyTakings(restaurantId, CHART_DAYS),
    }));
  });
}
