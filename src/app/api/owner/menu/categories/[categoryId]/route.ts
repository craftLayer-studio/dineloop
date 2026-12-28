import { handle, int, optStr, readBody } from "@/server/http";
import { asStaff } from "@/server/session";
import { deleteCategory, updateCategory } from "@/server/store";

type Ctx = RouteContext<"/api/owner/menu/categories/[categoryId]">;

export async function PATCH(request: Request, ctx: Ctx) {
  const { categoryId } = await ctx.params;
  return handle(async () => {
    const body = await readBody(request);
    const patch = {
      name: optStr(body, "name", 60),
      sortOrder: body.sortOrder === undefined ? undefined : int(body, "sortOrder"),
    };
    await asStaff("menu:edit", (staff) => updateCategory(staff.restaurantId, categoryId, patch), {
      action: "menu.category_changed",
      target: patch.name ?? categoryId,
    });
    return { ok: true };
  });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const { categoryId } = await ctx.params;
  return handle(async () => {
    await asStaff("menu:edit", (staff) => deleteCategory(staff.restaurantId, categoryId), { action: "menu.category_deleted", target: categoryId });
    return { ok: true };
  });
}
