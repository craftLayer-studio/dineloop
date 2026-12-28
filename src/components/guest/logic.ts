import { MAX_NOTE_LENGTH, type Bill, type BillPart, type Cart, type PaymentMethod } from "@/domain";

/** Dishes of the demo menu that have a photo. Other restaurants cannot upload photos yet, so theirs show none. */
const DEMO_PHOTOS: ReadonlySet<string> = new Set(["paneer-tikka", "chicken-65", "butter-chicken", "dal-makhani", "veg-biryani", "butter-naan"]);

export interface DishPhoto {
  thumb: string;
  full: string;
}

export function dishPhoto(itemId: string, isDemo: boolean): DishPhoto | undefined {
  if (!isDemo || !DEMO_PHOTOS.has(itemId)) return undefined;
  return { thumb: `/demo/dishes/${itemId}-640.webp`, full: `/demo/dishes/${itemId}.webp` };
}

/** How many of a dish are in the cart, over all sizes and notes. */
export function countInCart(cart: Cart, itemId: string): number {
  return cart.filter((l) => l.itemId === itemId).reduce((n, l) => n + l.qty, 0);
}

export type SpiceChoice = "chef" | "less" | "more";

export const SPICE_CHOICE_LABELS: Record<SpiceChoice, string> = {
  chef: "As it comes",
  less: "Less spicy",
  more: "More spicy",
};

/** The line the kitchen reads: the spice choice first, then the guest's own words. */
export function kitchenNote(spice: SpiceChoice, text: string): string | undefined {
  const parts = [spice === "chef" ? "" : SPICE_CHOICE_LABELS[spice], text.trim()].filter(Boolean);
  return parts.join(", ").slice(0, MAX_NOTE_LENGTH) || undefined;
}

export type ShareState = "paid" | "checking" | "due";

/** Only staff (or the demo) make a share "paid". A guest saying so makes it "checking". */
export function shareState(part: BillPart): ShareState {
  if (part.payment) return "paid";
  return part.claimed ? "checking" : "due";
}

export function sumShares(bill: Bill, state: ShareState): number {
  return bill.parts.filter((p) => shareState(p) === state).reduce((sum, p) => sum + p.amount, 0);
}

/** Ways to pay this restaurant offers here. A real one takes UPI only once it has saved a UPI ID. */
export function paymentMethods({ isDemo, hasUpi }: { isDemo: boolean; hasUpi: boolean }): PaymentMethod[] {
  if (isDemo) return ["upi", "card", "cash", "bank_transfer"];
  return hasUpi ? ["upi", "card", "cash"] : ["card", "cash"];
}

/** Shares this phone has seen waiting for staff, so it can tell when staff refuse one. */
export interface SeenClaims {
  billId: string;
  shares: readonly number[];
}

export function rememberClaims(seen: SeenClaims | undefined, bill: Bill | undefined): SeenClaims | undefined {
  if (!bill) return seen;
  const known = seen?.billId === bill.id ? seen.shares : [];
  const fresh = bill.parts.filter((p) => p.claimed && !known.includes(p.index)).map((p) => p.index);
  if (fresh.length === 0) return seen?.billId === bill.id ? seen : undefined;
  return { billId: bill.id, shares: [...known, ...fresh] };
}

/** Shares that were waiting for staff and are unpaid again: staff did not find the money. */
export function refusedShares(seen: SeenClaims | undefined, bill: Bill | undefined): number[] {
  if (!bill || seen?.billId !== bill.id) return [];
  return seen.shares.filter((i) => bill.parts[i] && shareState(bill.parts[i]) === "due");
}
