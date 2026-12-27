import { canSetStatus, STATION_LABELS, type Station } from "@/domain";
import { handle, oneOf, optStr, readBody } from "@/server/http";
import { requireStaff } from "@/server/session";
import { setOrderItemKitchenStatus, StoreError } from "@/server/store";

const STATIONS = Object.keys(STATION_LABELS) as Station[];

export async function POST(request: Request, ctx: RouteContext<"/api/orders/[orderId]/items/[itemId]/status">) {
  const { orderId, itemId: rawItemId } = await ctx.params;
  return handle(async () => {
    const staff = await requireStaff("kitchen:view");
    const itemId = Number(rawItemId);
    if (!Number.isInteger(itemId) || itemId < 1) throw new StoreError(400, "itemId must be a whole number");
    const body = await readBody(request);
    const to = oneOf(body, "to", ["cooking", "ready"] as const);
    if (!canSetStatus(staff.role, to)) throw new StoreError(403, "Your role cannot make that change.");
    const stationRaw = optStr(body, "station", 20);
    if (stationRaw && !STATIONS.includes(stationRaw as Station)) throw new StoreError(400, "Unknown station");
    return setOrderItemKitchenStatus(staff.restaurantId, orderId, itemId, to, Date.now(), staff.id, stationRaw as Station | undefined);
  });
}
