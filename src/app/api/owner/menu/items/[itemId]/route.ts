import { BadRequest, handle, readBody } from "@/server/http";
import { parseMenuItemInput } from "@/server/parse";
import { asStaff } from "@/server/session";
import { deleteMenuItem, setItemAvailable, updateMenuItem } from "@/server/store";

type Ctx = RouteContext<"/api/owner/menu/items/[itemId]">;

/** Replace the dish: details, sizes and prices. */
export async function PUT(request: Request, ctx: Ctx) {
  const { itemId } = await ctx.params;
  return handle(async () => {
    const input = parseMenuItemInput(await readBody(request));
    return asStaff("menu:edit", (staff) => updateMenuItem(staff.restaurantId, itemId, input), {
      action: "menu.dish_changed",
      target: input.name,
      detail: { price: input.variants[0]?.price ?? null },
    });
  });
}

/** Quick availability toggle (sold out / back on). */
export async function PATCH(request: Request, ctx: Ctx) {
  const { itemId } = await ctx.params;
  return handle(async () => {
    const { available } = await readBody(request);
    if (typeof available !== "boolean") throw new BadRequest("available must be true or false");
    await asStaff("menu:edit", (staff) => setItemAvailable(staff.restaurantId, itemId, available), {
      action: available ? "menu.dish_available" : "menu.dish_sold_out",
      target: itemId,
    });
    return { ok: true };
  });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const { itemId } = await ctx.params;
  return handle(async () => {
    await asStaff("menu:edit", (staff) => deleteMenuItem(staff.restaurantId, itemId), { action: "menu.dish_deleted", target: itemId });
    return { ok: true };
  });
}
