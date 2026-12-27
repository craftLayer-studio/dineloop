import { describe, expect, it } from "vitest";
import {
  applySubsidy,
  canCafeteriaTransition,
  nextPickupToken,
  priceCafeteriaCart,
  transitionCafeteriaOrder,
  type CafeteriaMenuItem,
  type EntitlementGroup,
} from "./cafeteria";

const staff: EntitlementGroup = {
  id: "staff",
  name: "Staff",
  kind: "full",
  percentCovered: 100,
  dailyCapPaise: 20000,
};
const student: EntitlementGroup = {
  id: "student",
  name: "Student",
  kind: "part",
  percentCovered: 50,
  dailyCapPaise: 8000,
};
const visitor: EntitlementGroup = {
  id: "visitor",
  name: "Visitor",
  kind: "none",
  percentCovered: 0,
  dailyCapPaise: null,
};

describe("applySubsidy", () => {
  it("covers a staff meal in full until the daily cap", () => {
    const split = applySubsidy({ grossPaise: 12000, group: staff, alreadySubsidisedTodayPaise: 0 });
    expect(split).toEqual({
      grossPaise: 12000,
      subsidyPaise: 12000,
      dinerPayablePaise: 0,
      remainingCapPaise: 8000,
    });
  });

  it("caps staff subsidy and charges the diner the rest", () => {
    const split = applySubsidy({ grossPaise: 15000, group: staff, alreadySubsidisedTodayPaise: 12000 });
    expect(split.subsidyPaise).toBe(8000);
    expect(split.dinerPayablePaise).toBe(7000);
    expect(split.remainingCapPaise).toBe(0);
  });

  it("covers half of a student bill, rounded to the paisa", () => {
    const split = applySubsidy({ grossPaise: 10001, group: student, alreadySubsidisedTodayPaise: 0 });
    expect(split.subsidyPaise).toBe(5001);
    expect(split.dinerPayablePaise).toBe(5000);
  });

  it("leaves visitors paying the full bill", () => {
    const split = applySubsidy({ grossPaise: 9000, group: visitor, alreadySubsidisedTodayPaise: 0 });
    expect(split.subsidyPaise).toBe(0);
    expect(split.dinerPayablePaise).toBe(9000);
    expect(split.remainingCapPaise).toBeNull();
  });

  it("treats a negative already-subsidised total as zero used", () => {
    const split = applySubsidy({ grossPaise: 12000, group: staff, alreadySubsidisedTodayPaise: -4000 });
    expect(split.subsidyPaise).toBe(12000);
    expect(split.remainingCapPaise).toBe(8000);
  });
});

describe("cafeteria cart and tokens", () => {
  const menu: CafeteriaMenuItem[] = [
    { id: "idli", outletId: "south", name: "Idli", pricePaise: 4000, veg: true, available: true },
    { id: "dosa", outletId: "south", name: "Dosa", pricePaise: 7000, veg: true, available: false },
  ];

  it("prices only available items from the server menu", () => {
    const priced = priceCafeteriaCart(menu, [{ itemId: "idli", qty: 2 }]);
    expect(priced.grossPaise).toBe(8000);
    expect(() => priceCafeteriaCart(menu, [{ itemId: "dosa", qty: 1 }])).toThrow(/sold out/);
    expect(() => priceCafeteriaCart(menu, [{ itemId: "missing", qty: 1 }])).toThrow(/not on this counter/);
  });

  it("formats pickup tokens and allows only the documented status moves", () => {
    expect(nextPickupToken(7)).toBe("C007");
    expect(nextPickupToken(8)).toBe("C008");
    expect(canCafeteriaTransition("placed", "accepted")).toBe(true);
    expect(canCafeteriaTransition("ready", "cancelled")).toBe(false);
    expect(() => transitionCafeteriaOrder("collected", "ready")).toThrow(/Cannot move/);
  });
});
