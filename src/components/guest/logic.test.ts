import { describe, expect, it } from "vitest";
import { claimPart, computeBill, createBill, payPart, type Bill, type Order } from "@/domain";
import { countInCart, dishPhoto, kitchenNote, paymentMethods, refusedShares, rememberClaims, shareState, sumShares } from "./logic";

const order: Order = {
  id: "o1",
  restaurantId: "r1",
  sessionId: "s1",
  tableId: "t1",
  status: "served",
  createdAt: 0,
  events: [],
  items: [{ itemId: "dal", variantId: "full", name: "Dal", variantName: "Full", unitPrice: 20_000, qty: 1, station: "curry", prepMinutes: 10 }],
};

const billOf = (splitCount: number): Bill =>
  createBill({ id: "b1", sessionId: "s1", summary: computeBill([order], { taxPercent: 0, tipPercent: 0 }), splitCount, at: 0 });

describe("dishPhoto", () => {
  it("shows a photo only for demo dishes that have one", () => {
    expect(dishPhoto("butter-naan", true)?.thumb).toBe("/demo/dishes/butter-naan-640.webp");
    expect(dishPhoto("fish-curry", true)).toBeUndefined();
    expect(dishPhoto("butter-naan", false)).toBeUndefined();
  });
});

describe("kitchenNote", () => {
  it("puts the spice choice before the guest's words", () => {
    expect(kitchenNote("less", " no onion ")).toBe("Less spicy, no onion");
  });

  it("is empty when nothing was asked for", () => {
    expect(kitchenNote("chef", "  ")).toBeUndefined();
  });

  it("never grows past what an order accepts", () => {
    expect(kitchenNote("more", "x".repeat(300))).toHaveLength(140);
  });
});

describe("countInCart", () => {
  it("adds up sizes and notes of one dish", () => {
    const cart = [
      { itemId: "dal", variantId: "half", qty: 1 },
      { itemId: "dal", variantId: "full", qty: 2, note: "Less spicy" },
      { itemId: "naan", variantId: "regular", qty: 4 },
    ];
    expect(countInCart(cart, "dal")).toBe(3);
  });
});

describe("paymentMethods", () => {
  it("offers UPI at a real restaurant only when it has a UPI ID", () => {
    expect(paymentMethods({ isDemo: false, hasUpi: true })).toContain("upi");
    expect(paymentMethods({ isDemo: false, hasUpi: false })).toEqual(["card", "cash"]);
  });
});

describe("bill shares", () => {
  it("keeps a claimed share apart from paid and due", () => {
    const bill = claimPart(payPart(billOf(4), 0, "cash", 1), 1, "upi", 2);
    expect(bill.parts.map(shareState)).toEqual(["paid", "checking", "due", "due"]);
    expect(sumShares(bill, "due")).toBe(10_000);
    expect(sumShares(bill, "checking")).toBe(5_000);
  });

  it("notices when staff refuse a claim", () => {
    const seen = rememberClaims(undefined, claimPart(billOf(2), 1, "upi", 1));
    expect(refusedShares(seen, claimPart(billOf(2), 1, "upi", 1))).toEqual([]);
    expect(refusedShares(seen, billOf(2))).toEqual([1]);
    expect(refusedShares(seen, payPart(billOf(2), 1, "upi", 2))).toEqual([]);
  });

  it("returns the same record when nothing new was claimed, and forgets another bill", () => {
    const seen = rememberClaims(undefined, claimPart(billOf(2), 0, "upi", 1));
    expect(rememberClaims(seen, billOf(2))).toBe(seen);
    expect(rememberClaims(seen, { ...billOf(2), id: "b2" })).toBeUndefined();
    expect(refusedShares(seen, { ...billOf(2), id: "b2" })).toEqual([]);
  });
});
