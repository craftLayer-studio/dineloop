import { describe, expect, it } from "vitest";
import { parseMenuImport, type Menu } from "@/domain";
import { importText, previewImport } from "./import-preview";

const MENU = {
  categories: [{ id: "c1", name: "Breads", sortOrder: 1 }],
  items: [{ id: "naan", categoryId: "c1", name: "Butter Naan" }],
} as unknown as Menu;

describe("previewImport", () => {
  it("adds readable lines and explains the ones it leaves out", () => {
    const preview = previewImport("Breads, Garlic Naan, 70, veg\nBreads, butter naan, 60, veg\nBreads, Roti, free, veg", MENU);
    expect(preview.dishes.map((d) => d.name)).toEqual(["Garlic Naan"]);
    expect(preview.skipped).toEqual(['Line 3: "free" is not a price in rupees.', "butter naan is already on the menu in Breads."]);
  });
});

describe("importText", () => {
  it("reads back as the same dishes, commas included", () => {
    const { dishes } = parseMenuImport('Mains,"Rajma, chawal",180.50,veg\nMains,Chicken curry,320,nonveg');
    expect(parseMenuImport(importText(dishes))).toEqual({ dishes, errors: [] });
  });
});
