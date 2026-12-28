import { handle, readBody, str } from "@/server/http";
import { asStaff } from "@/server/session";
import { importMenu } from "@/server/store";

const MAX_IMPORT_BYTES = 60_000;

/** Add a pasted price list. All lines are saved or none. */
export async function POST(request: Request) {
  return handle(async () => {
    const text = str(await readBody(request, MAX_IMPORT_BYTES), "text", MAX_IMPORT_BYTES);
    return asStaff(
      "menu:edit",
      (staff) => importMenu(staff.restaurantId, text),
      (r) => ({ action: "menu.imported", detail: { dishes: r.dishes, categories: r.categories } }),
    );
  });
}
