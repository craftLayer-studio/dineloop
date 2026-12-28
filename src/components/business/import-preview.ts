import { parseMenuImport, type ImportedDish, type Menu } from "@/domain";

export interface ImportPreview {
  /** Dishes that will be added. */
  dishes: ImportedDish[];
  /** Why each other line is left out. */
  skipped: string[];
}

/** What a pasted price list would add. Lines that cannot be read, and dishes already on the menu, are left out. */
export function previewImport(text: string, menu: Menu): ImportPreview {
  const { dishes, errors } = parseMenuImport(text);
  const categoryName = new Map(menu.categories.map((c) => [c.id, c.name.toLowerCase()]));
  const saved = new Set(menu.items.map((i) => `${categoryName.get(i.categoryId)}|${i.name.toLowerCase()}`));
  const isSaved = (d: ImportedDish) => saved.has(`${d.category.toLowerCase()}|${d.name.toLowerCase()}`);
  return {
    dishes: dishes.filter((d) => !isSaved(d)),
    skipped: [...errors, ...dishes.filter(isSaved).map((d) => `${d.name} is already on the menu in ${d.category}.`)],
  };
}

/** The dishes of a preview as import text. Tabs, because a dish name may hold a comma. */
export function importText(dishes: readonly ImportedDish[]): string {
  return dishes.map((d) => [d.category, d.name, String(d.price / 100), d.veg ? "veg" : "nonveg"].join("\t")).join("\n");
}
