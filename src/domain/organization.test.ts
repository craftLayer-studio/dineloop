import { describe, expect, it } from "vitest";
import { canPublish, isBusinessCategory, isValidFssai, isValidGstin, isValidPin, setupSteps, type OutletSetup } from "./organization";

const empty: OutletSetup = { status: "draft", hasAddress: false, dishes: 0, tables: 0, hasUpi: false, teamSize: 1 };

describe("organization", () => {
  it("checks a GSTIN's format and check digit", () => {
    expect(isValidGstin("27AAPFU0939F1ZV")).toBe(true);
    expect(isValidGstin("27AAPFU0939F1ZW")).toBe(false);
    expect(isValidGstin("27aapfu0939f1zv")).toBe(false);
    expect(isValidGstin("")).toBe(false);
  });

  it("checks FSSAI numbers, PIN codes and categories", () => {
    expect(isValidFssai("11521001000123")).toBe(true);
    expect(isValidFssai("1152100100012")).toBe(false);
    expect(isValidPin("411001")).toBe(true);
    expect(isValidPin("011001")).toBe(false);
    expect(isBusinessCategory("cafe")).toBe(true);
    expect(isBusinessCategory("toString")).toBe(false);
  });

  it("needs address, menu and tables to publish; UPI and team are optional", () => {
    expect(canPublish(empty)).toBe(false);
    expect(canPublish({ ...empty, hasAddress: true, dishes: 3 })).toBe(false);
    expect(canPublish({ ...empty, hasAddress: true, dishes: 3, tables: 2 })).toBe(true);
    expect(setupSteps(empty).filter((x) => x.required).map((x) => x.id)).toEqual(["profile", "menu", "tables"]);
  });
});
