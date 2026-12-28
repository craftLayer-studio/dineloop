import { describe, expect, it } from "vitest";
import { MAX_IMPORT_LINES, parseMenuImport } from "./menu-import";

describe("parseMenuImport", () => {
  it("reads commas, tabs, quotes and a header row", () => {
    const { dishes, errors } = parseMenuImport('Category, Dish, Price, Veg\nMains, "Dal, slow cooked", 240, veg\n\nTandoor\tSeekh kebab\t₹320.50\tNon-Veg\r\nDrinks, Lassi, Rs 90, v');
    expect(errors).toEqual([]);
    expect(dishes).toEqual([
      { category: "Mains", name: "Dal, slow cooked", price: 24_000, veg: true, station: "curry" },
      { category: "Tandoor", name: "Seekh kebab", price: 32_050, veg: false, station: "tandoor" },
      { category: "Drinks", name: "Lassi", price: 9_000, veg: true, station: "bar" },
    ]);
  });

  it("names the line and the problem", () => {
    const { errors } = parseMenuImport("Mains, Dal, free, veg\nMains, Paneer, 200\nMains, Rice, 90, veg\nmains, rice, 95, veg\nX, Y, 1, veg");
    expect(errors).toHaveLength(4);
    expect(errors[0]).toMatch(/Line 1.*not a price/);
    expect(errors[1]).toMatch(/Line 2.*veg or nonveg/);
    expect(errors[2]).toMatch(/Line 4.*twice/);
  });

  it("refuses very long lists", () => {
    const { dishes, errors } = parseMenuImport(Array.from({ length: MAX_IMPORT_LINES + 1 }, (_, i) => `Mains, Dish ${i}, 10, veg`).join("\n"));
    expect(dishes).toEqual([]);
    expect(errors).toHaveLength(1);
  });
});
