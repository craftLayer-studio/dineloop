import { handle, readBody } from "@/server/http";
import { parseMenuItemInput } from "@/server/parse";
import { asStaff } from "@/server/session";
import { addMenuItem } from "@/server/store";

export async function POST(request: Request) {
  return handle(async () => {
    const input = parseMenuItemInput(await readBody(request));
    return asStaff("menu:edit", (staff) => addMenuItem(staff.restaurantId, input), { action: "menu.dish_added", target: input.name });
  });
}
