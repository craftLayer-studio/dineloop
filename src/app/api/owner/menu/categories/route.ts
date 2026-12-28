import { handle, readBody, str } from "@/server/http";
import { asStaff } from "@/server/session";
import { addCategory } from "@/server/store";

export async function POST(request: Request) {
  return handle(async () => {
    const name = str(await readBody(request), "name", 60);
    return asStaff("menu:edit", (staff) => addCategory(staff.restaurantId, name), { action: "menu.category_added", target: name });
  });
}
