import type { CafeteriaCartLine } from "@/domain";
import { BadRequest } from "./http";

export function parseCafeteriaCart(value: unknown): CafeteriaCartLine[] {
  if (!Array.isArray(value) || value.length === 0) throw new BadRequest("cart is required");
  return value.map((line, i) => {
    if (typeof line !== "object" || line === null) throw new BadRequest(`cart[${i}] must be an object`);
    const row = line as Record<string, unknown>;
    if (typeof row.itemId !== "string" || row.itemId.length === 0) throw new BadRequest(`cart[${i}].itemId is required`);
    if (typeof row.qty !== "number" || !Number.isInteger(row.qty)) throw new BadRequest(`cart[${i}].qty must be a whole number`);
    return { itemId: row.itemId, qty: row.qty };
  });
}
