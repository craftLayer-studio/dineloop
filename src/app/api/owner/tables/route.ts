import { handle, int, readBody, str } from "@/server/http";
import { asStaff } from "@/server/session";
import { addTable } from "@/server/store";

export async function POST(request: Request) {
  return handle(async () => {
    const body = await readBody(request);
    const input = { label: str(body, "label", 20), seats: int(body, "seats") };
    return asStaff("tables:manage", (staff) => addTable(staff.restaurantId, input), {
      action: "table.added",
      target: input.label,
      detail: { seats: input.seats },
    });
  });
}
