/** Turn a pasted price list into dishes: one per line, "Category, Dish, Price, veg|nonveg", comma or tab separated. */
import type { Station } from "./menu";
import { MAX_PRICE, parseRupees } from "./menu-edit";
import type { Paise } from "./money";

export const MAX_IMPORT_LINES = 300;

export interface ImportedDish {
  category: string;
  name: string;
  price: Paise;
  veg: boolean;
  station: Station;
}

export interface MenuImport {
  dishes: ImportedDish[];
  errors: string[];
}

const NON_VEG = /^(non[\s-]?veg(etarian)?|nv|n)$/i;
const VEG = /^(veg(etarian)?|v|y|yes)$/i;

/** Split one line on tabs, or on commas outside double quotes (a spreadsheet pastes tabs, a CSV has commas). */
function cells(line: string): string[] {
  if (line.includes("\t")) return line.split("\t").map((c) => c.trim());
  const out: string[] = [];
  let cell = "";
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) {
      out.push(cell.trim());
      cell = "";
    } else cell += ch;
  }
  return [...out, cell.trim()];
}

function stationFor(category: string): Station {
  if (/drink|beverage|juice|chai|tea|coffee|shake|lassi|soda|beer|wine|cocktail/i.test(category)) return "bar";
  if (/dessert|sweet|ice|salad|cold/i.test(category)) return "cold";
  if (/tandoor|bread|naan|roti|kebab/i.test(category)) return "tandoor";
  if (/grill|starter|snack|fry|burger|sandwich|pizza/i.test(category)) return "grill";
  return "curry";
}

export function parseMenuImport(text: string): MenuImport {
  const lines = text
    .split(/\r?\n/)
    .map((line, i) => ({ line: line.trim(), no: i + 1 }))
    .filter(({ line }) => line.length > 0);
  if (lines.length > MAX_IMPORT_LINES) return { dishes: [], errors: [`Paste up to ${MAX_IMPORT_LINES} dishes at a time.`] };

  const dishes: ImportedDish[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const { line, no } of lines) {
    const [category = "", name = "", priceText = "", vegText = ""] = cells(line);
    // A header row such as "Category, Dish, Price, Veg" is skipped, not reported.
    if (no === lines[0].no && /^category$/i.test(category)) continue;
    const price = parseRupees(priceText.replace(/^rs\.?/i, ""));
    if (category.length < 2 || category.length > 40) errors.push(`Line ${no}: category must be 2 to 40 characters.`);
    else if (name.length < 2 || name.length > 80) errors.push(`Line ${no}: dish name must be 2 to 80 characters.`);
    else if (price === undefined || price <= 0 || price > MAX_PRICE) errors.push(`Line ${no}: "${priceText}" is not a price in rupees.`);
    else if (!VEG.test(vegText) && !NON_VEG.test(vegText)) errors.push(`Line ${no}: say veg or nonveg in the last column.`);
    else {
      const key = `${category}|${name}`.toLowerCase();
      if (seen.has(key)) {
        errors.push(`Line ${no}: ${name} appears twice in ${category}.`);
        continue;
      }
      seen.add(key);
      dishes.push({ category, name, price, veg: !NON_VEG.test(vegText), station: stationFor(category) });
    }
  }
  return { dishes, errors };
}
