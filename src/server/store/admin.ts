/**
 * Owner and manager use cases: tables and their QR tokens, the menu editor, and restaurant settings.
 * Callers check the role first (see src/server/session.ts); every query here is scoped to the restaurant.
 */
import { and, asc, eq, isNull, max, sql } from "drizzle-orm";
import {
  isValidHttpsUrl,
  isValidVpa,
  parseMenuImport,
  slugify,
  validateMenuItem,
  type Menu,
  type MenuItem,
  type MenuItemInput,
} from "@/domain";
import { getDb, rootDb, schema as s, type DbOrTx } from "../db/client";
import { StoreError } from "./errors";
import { insertMenuItem, loadMenu, newToken, loadRestaurant } from "./repo";

export interface TableWithToken {
  id: string;
  label: string;
  seats: number;
  qrToken: string;
}

export interface TokenTable {
  tableId: string;
  restaurantId: string;
  label: string;
  /** False while the outlet is a draft or the business is suspended: only its own staff may preview it. */
  open: boolean;
}

/** The table a QR token points at. Unknown or rotated tokens are a 404. */
export async function tableForToken(token: string): Promise<TokenTable> {
  const invalid = new StoreError(404, "This QR code is not valid any more. Ask staff for help.");
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) throw invalid;
  const db = await rootDb();
  const [row] = await db
    .select({ table: s.tables, status: s.restaurants.status, organization: s.organizations.status })
    .from(s.tables)
    .innerJoin(s.restaurants, eq(s.restaurants.id, s.tables.restaurantId))
    .leftJoin(s.organizations, eq(s.organizations.id, s.restaurants.organizationId))
    .where(and(eq(s.tables.qrToken, token), eq(s.tables.active, true)));
  if (!row) throw invalid;
  return {
    tableId: row.table.id,
    restaurantId: row.table.restaurantId,
    label: row.table.label,
    open: row.status === "published" && row.organization !== "suspended",
  };
}

export async function listTablesWithTokens(restaurantId: string): Promise<TableWithToken[]> {
  const db = await getDb();
  return db
    .select({ id: s.tables.id, label: s.tables.label, seats: s.tables.seats, qrToken: s.tables.qrToken })
    .from(s.tables)
    .where(and(eq(s.tables.restaurantId, restaurantId), eq(s.tables.active, true)))
    .orderBy(asc(s.tables.sortOrder), asc(s.tables.label));
}

/** Issue a new random token for a table. The old printed QR stops working immediately. */
export async function rotateTableToken(restaurantId: string, tableId: string): Promise<TableWithToken> {
  const db = await getDb();
  const [row] = await db
    .update(s.tables)
    .set({ qrToken: newToken() })
    .where(and(eq(s.tables.id, tableId), eq(s.tables.restaurantId, restaurantId)))
    .returning({ id: s.tables.id, label: s.tables.label, seats: s.tables.seats, qrToken: s.tables.qrToken });
  if (!row) throw new StoreError(404, "Unknown table");
  return row;
}

export async function addTable(restaurantId: string, input: { label: string; seats: number }): Promise<TableWithToken> {
  const label = input.label.trim();
  if (label.length < 1 || label.length > 12) throw new StoreError(400, "Table label must be 1 to 12 characters");
  if (!Number.isInteger(input.seats) || input.seats < 1 || input.seats > 30) throw new StoreError(400, "Seats must be 1 to 30");
  const db = await getDb();
  const existing = await listTablesWithTokens(restaurantId);
  if (existing.some((t) => t.label.toLowerCase() === label.toLowerCase())) throw new StoreError(409, "A table with that label exists");
  const [{ top }] = await db
    .select({ top: max(s.tables.sortOrder) })
    .from(s.tables)
    .where(eq(s.tables.restaurantId, restaurantId));
  const id = `${restaurantId.slice(0, 12)}-${slugify(label)}-${newToken().slice(0, 6)}`;
  const [row] = await db
    .insert(s.tables)
    .values({ id, restaurantId, label, seats: input.seats, qrToken: newToken(), sortOrder: (top ?? 0) + 1 })
    .returning({ id: s.tables.id, label: s.tables.label, seats: s.tables.seats, qrToken: s.tables.qrToken });
  return row;
}

// Menu editor -----------------------------------------------------------------------------------------

export async function ownerMenu(restaurantId: string): Promise<Menu> {
  return loadMenu(await getDb(), restaurantId);
}

const MAX_IMPORT_ERRORS_SHOWN = 5;
/** Pasted lists have no prep time, so new dishes start with a middle-of-the-road estimate the owner can edit. */
const IMPORT_PREP_MINUTES = 15;

const uniqueId = (base: string) => `${base}-${newToken().slice(0, 6).toLowerCase().replace(/[^a-z0-9]/g, "x")}`;

export async function addCategory(restaurantId: string, name: string): Promise<{ id: string }> {
  const clean = name.trim();
  if (clean.length < 2 || clean.length > 40) throw new StoreError(400, "Category name must be 2 to 40 characters");
  const db = await getDb();
  const [{ top }] = await db
    .select({ top: max(s.menuCategories.sortOrder) })
    .from(s.menuCategories)
    .where(eq(s.menuCategories.restaurantId, restaurantId));
  const id = uniqueId(slugify(clean));
  await db.insert(s.menuCategories).values({ id, restaurantId, name: clean, sortOrder: (top ?? 0) + 1 });
  return { id };
}

export async function updateCategory(
  restaurantId: string,
  categoryId: string,
  input: { name?: string; sortOrder?: number },
): Promise<void> {
  const patch: { name?: string; sortOrder?: number } = {};
  if (input.name !== undefined) {
    const clean = input.name.trim();
    if (clean.length < 2 || clean.length > 40) throw new StoreError(400, "Category name must be 2 to 40 characters");
    patch.name = clean;
  }
  if (input.sortOrder !== undefined) {
    if (!Number.isInteger(input.sortOrder) || Math.abs(input.sortOrder) > 1000) throw new StoreError(400, "Bad sort order");
    patch.sortOrder = input.sortOrder;
  }
  if (Object.keys(patch).length === 0) return;
  const db = await getDb();
  const res = await db
    .update(s.menuCategories)
    .set(patch)
    .where(and(eq(s.menuCategories.id, categoryId), eq(s.menuCategories.restaurantId, restaurantId)))
    .returning({ id: s.menuCategories.id });
  if (res.length === 0) throw new StoreError(404, "Unknown category");
}

export async function deleteCategory(restaurantId: string, categoryId: string): Promise<void> {
  const db = await getDb();
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(s.menuItems)
    .where(and(eq(s.menuItems.categoryId, categoryId), eq(s.menuItems.restaurantId, restaurantId)));
  if (n > 0) throw new StoreError(409, "Move or delete the dishes in this category first");
  const res = await db
    .delete(s.menuCategories)
    .where(and(eq(s.menuCategories.id, categoryId), eq(s.menuCategories.restaurantId, restaurantId)))
    .returning({ id: s.menuCategories.id });
  if (res.length === 0) throw new StoreError(404, "Unknown category");
}

async function categoryIds(db: DbOrTx, restaurantId: string): Promise<string[]> {
  const rows = await db
    .select({ id: s.menuCategories.id })
    .from(s.menuCategories)
    .where(eq(s.menuCategories.restaurantId, restaurantId));
  return rows.map((r) => r.id);
}

function toItem(id: string, input: MenuItemInput, existing?: MenuItem): MenuItem {
  const used = new Set<string>();
  const variants = input.variants.map((v) => {
    // Keep ids of sizes that still exist so open carts keep working; new sizes get a slug id.
    let vid = v.id && existing?.variants.some((e) => e.id === v.id) ? v.id : slugify(v.name);
    while (used.has(vid)) vid = `${vid}-2`;
    used.add(vid);
    return { id: vid, name: v.name.trim(), price: v.price };
  });
  return {
    id,
    categoryId: input.categoryId,
    name: input.name.trim(),
    description: input.description.trim(),
    veg: input.veg,
    spice: input.spice,
    allergens: [...new Set(input.allergens)],
    variants,
    station: input.station,
    prepMinutes: input.prepMinutes,
    available: input.available,
    deal:
      input.dealPercentOff && input.dealLabel?.trim()
        ? { label: input.dealLabel.trim(), percentOff: input.dealPercentOff }
        : undefined,
  };
}

export async function addMenuItem(restaurantId: string, input: MenuItemInput): Promise<MenuItem> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const errors = validateMenuItem(input, await categoryIds(tx, restaurantId));
    if (errors.length) throw new StoreError(400, errors.join("; "));
    const item = toItem(uniqueId(slugify(input.name)), input);
    const [{ top }] = await tx
      .select({ top: max(s.menuItems.sortOrder) })
      .from(s.menuItems)
      .where(eq(s.menuItems.restaurantId, restaurantId));
    await insertMenuItem(tx, restaurantId, item, (top ?? 0) + 1);
    return item;
  });
}

/** Replace an item's details, sizes and prices. Past orders keep their snapshot prices. */
export async function updateMenuItem(restaurantId: string, itemId: string, input: MenuItemInput): Promise<MenuItem> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const menu = await loadMenu(tx, restaurantId);
    const existing = menu.items.find((i) => i.id === itemId);
    if (!existing) throw new StoreError(404, "Unknown dish");
    const errors = validateMenuItem(input, menu.categories.map((c) => c.id));
    if (errors.length) throw new StoreError(400, errors.join("; "));
    const item = toItem(itemId, input, existing);
    const [row] = await tx
      .select({ sortOrder: s.menuItems.sortOrder })
      .from(s.menuItems)
      .where(and(eq(s.menuItems.id, itemId), eq(s.menuItems.restaurantId, restaurantId)));
    await tx.delete(s.menuItems).where(and(eq(s.menuItems.id, itemId), eq(s.menuItems.restaurantId, restaurantId)));
    await insertMenuItem(tx, restaurantId, item, row.sortOrder);
    return item;
  });
}

export async function setItemAvailable(restaurantId: string, itemId: string, available: boolean): Promise<void> {
  const db = await getDb();
  const res = await db
    .update(s.menuItems)
    .set({ available })
    .where(and(eq(s.menuItems.id, itemId), eq(s.menuItems.restaurantId, restaurantId)))
    .returning({ id: s.menuItems.id });
  if (res.length === 0) throw new StoreError(404, "Unknown dish");
}

export async function deleteMenuItem(restaurantId: string, itemId: string): Promise<void> {
  const db = await getDb();
  const res = await db
    .delete(s.menuItems)
    .where(and(eq(s.menuItems.id, itemId), eq(s.menuItems.restaurantId, restaurantId)))
    .returning({ id: s.menuItems.id });
  if (res.length === 0) throw new StoreError(404, "Unknown dish");
}

/** Add a pasted price list in one go. Categories are matched by name; nothing is saved if any line is wrong. */
export async function importMenu(restaurantId: string, text: string): Promise<{ dishes: number; categories: number }> {
  const { dishes, errors } = parseMenuImport(text);
  if (errors.length) throw new StoreError(400, errors.slice(0, MAX_IMPORT_ERRORS_SHOWN).join(" "));
  if (dishes.length === 0) throw new StoreError(400, "Paste at least one dish.");
  const db = await getDb();
  return db.transaction(async (tx) => {
    const menu = await loadMenu(tx, restaurantId);
    const byName = new Map(menu.categories.map((c) => [c.name.toLowerCase(), c.id]));
    const taken = new Set(menu.items.map((i) => `${i.categoryId}|${i.name.toLowerCase()}`));
    const known = byName.size;
    let sortOrder = menu.items.length;
    for (const dish of dishes) {
      const key = dish.category.toLowerCase();
      const categoryId = byName.get(key) ?? uniqueId(slugify(dish.category));
      if (!byName.has(key)) {
        await tx.insert(s.menuCategories).values({ id: categoryId, restaurantId, name: dish.category, sortOrder: byName.size + 1 });
        byName.set(key, categoryId);
      }
      if (taken.has(`${categoryId}|${dish.name.toLowerCase()}`)) {
        throw new StoreError(409, `${dish.name} is already on the menu in ${dish.category}. Remove that line and try again.`);
      }
      const item = toItem(uniqueId(slugify(dish.name)), {
        categoryId,
        name: dish.name,
        description: "",
        veg: dish.veg,
        spice: 0,
        station: dish.station,
        prepMinutes: IMPORT_PREP_MINUTES,
        allergens: [],
        variants: [{ name: "Regular", price: dish.price }],
        available: true,
      });
      await insertMenuItem(tx, restaurantId, item, ++sortOrder);
    }
    return { dishes: dishes.length, categories: byName.size - known };
  });
}

/** Take a table off the floor. Its history stays; its QR code stops working. */
export async function removeTable(restaurantId: string, tableId: string): Promise<{ label: string }> {
  const db = await getDb();
  const [open] = await db
    .select({ id: s.tableSessions.id })
    .from(s.tableSessions)
    .where(and(eq(s.tableSessions.tableId, tableId), isNull(s.tableSessions.closedAt)));
  if (open) throw new StoreError(409, "Guests are sitting at that table. Close their bill first.");
  const [row] = await db
    .update(s.tables)
    .set({ active: false, qrToken: newToken() })
    .where(and(eq(s.tables.id, tableId), eq(s.tables.restaurantId, restaurantId), eq(s.tables.active, true)))
    .returning({ label: s.tables.label });
  if (!row) throw new StoreError(404, "Unknown table");
  return row;
}

// Restaurant settings ---------------------------------------------------------------------------------

const MAX_TAX_PERCENT = 100;

/** Demo restaurants may save too: the review, GST and UPI fields are how the placeholder kitchen is shown. */
export async function updateOwnerSettings(
  restaurantId: string,
  input: { googleReviewUrl?: string | null; taxPercent?: number; upiVpa?: string },
): Promise<void> {
  const patch: { googleReviewUrl?: string | null; taxPercent?: number; upiVpa?: string } = {};

  if (input.googleReviewUrl !== undefined) {
    const url = input.googleReviewUrl?.trim() || null;
    if (url && !isValidHttpsUrl(url)) throw new StoreError(400, "The review link must be an https:// address.");
    patch.googleReviewUrl = url;
  }

  if (input.taxPercent !== undefined) {
    if (!Number.isFinite(input.taxPercent) || input.taxPercent < 0 || input.taxPercent > MAX_TAX_PERCENT) {
      throw new StoreError(400, "GST percent must be a number from 0 to 100");
    }
    patch.taxPercent = input.taxPercent;
  }

  const db = await getDb();
  if (input.upiVpa !== undefined) {
    const vpa = input.upiVpa.trim();
    // A real outlet may leave it empty to take no UPI from the guest page. The demo always shows its placeholder.
    const mayBeEmpty = !(await loadRestaurant(db, restaurantId)).isDemo;
    if (!(vpa === "" && mayBeEmpty) && !isValidVpa(vpa)) throw new StoreError(400, "Enter a valid UPI ID, like name@bank");
    patch.upiVpa = vpa;
  }

  if (Object.keys(patch).length === 0) return;
  const res = await db
    .update(s.restaurants)
    .set(patch)
    .where(eq(s.restaurants.id, restaurantId))
    .returning({ id: s.restaurants.id });
  if (res.length === 0) throw new StoreError(404, "Unknown restaurant");
}
