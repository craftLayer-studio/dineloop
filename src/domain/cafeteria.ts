import { assertPaise, percentOf, type Paise } from "./money";

export type EntitlementKind = "full" | "part" | "none";

export interface EntitlementGroup {
  id: string;
  name: string;
  kind: EntitlementKind;
  /** Share of the bill the institution covers, 0–100. Ignored when kind is none. */
  percentCovered: number;
  /** Null means no daily cap. */
  dailyCapPaise: Paise | null;
}

export interface SubsidySplit {
  grossPaise: Paise;
  subsidyPaise: Paise;
  dinerPayablePaise: Paise;
  remainingCapPaise: Paise | null;
}

/**
 * Institution subsidy for one cafeteria bill. All inputs and outputs are integer paise.
 * Daily cap limits today's institution spend for this member, not the diner's own cash.
 */
export function applySubsidy(params: {
  grossPaise: Paise;
  group: EntitlementGroup;
  alreadySubsidisedTodayPaise: Paise;
}): SubsidySplit {
  assertPaise(params.grossPaise, "gross");
  if (!Number.isInteger(params.alreadySubsidisedTodayPaise)) {
    throw new Error(`already subsidised today must be a non-negative integer number of paise, got ${params.alreadySubsidisedTodayPaise}`);
  }
  // A reversing ledger row can land after a day boundary; treat a negative net as zero used.
  const alreadySubsidisedTodayPaise = Math.max(0, params.alreadySubsidisedTodayPaise);
  const { group } = params;
  if (!Number.isFinite(group.percentCovered) || group.percentCovered < 0 || group.percentCovered > 100) {
    throw new Error(`percentCovered must be between 0 and 100, got ${group.percentCovered}`);
  }
  if (group.dailyCapPaise !== null) assertPaise(group.dailyCapPaise, "daily cap");

  let uncapped = 0;
  if (group.kind === "full") uncapped = params.grossPaise;
  else if (group.kind === "part") uncapped = percentOf(params.grossPaise, group.percentCovered);

  let remainingCapPaise: Paise | null = null;
  if (group.dailyCapPaise !== null) {
    remainingCapPaise = Math.max(0, group.dailyCapPaise - alreadySubsidisedTodayPaise);
    uncapped = Math.min(uncapped, remainingCapPaise);
  }

  const subsidyPaise = Math.min(params.grossPaise, uncapped);
  return {
    grossPaise: params.grossPaise,
    subsidyPaise,
    dinerPayablePaise: params.grossPaise - subsidyPaise,
    remainingCapPaise: remainingCapPaise === null ? null : remainingCapPaise - subsidyPaise,
  };
}

export type CafeteriaOrderStatus = "placed" | "accepted" | "preparing" | "ready" | "collected" | "cancelled";

export const CAFETERIA_STATUS_LABELS: Record<CafeteriaOrderStatus, string> = {
  placed: "Waiting for the counter",
  accepted: "Accepted",
  preparing: "Preparing",
  ready: "Ready for pickup",
  collected: "Collected",
  cancelled: "Cancelled",
};

export const CAFETERIA_TRANSITIONS: Record<CafeteriaOrderStatus, readonly CafeteriaOrderStatus[]> = {
  placed: ["accepted", "cancelled"],
  accepted: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["collected"],
  collected: [],
  cancelled: [],
};

export function canCafeteriaTransition(from: CafeteriaOrderStatus, to: CafeteriaOrderStatus): boolean {
  return CAFETERIA_TRANSITIONS[from].includes(to);
}

export function isCafeteriaTerminal(status: CafeteriaOrderStatus): boolean {
  return CAFETERIA_TRANSITIONS[status].length === 0;
}

export class InvalidCafeteriaTransitionError extends Error {
  constructor(
    public readonly from: CafeteriaOrderStatus,
    public readonly to: CafeteriaOrderStatus,
  ) {
    super(`Cannot move a cafeteria order from ${from} to ${to}`);
    this.name = "InvalidCafeteriaTransitionError";
  }
}

export function transitionCafeteriaOrder(from: CafeteriaOrderStatus, to: CafeteriaOrderStatus): CafeteriaOrderStatus {
  if (!canCafeteriaTransition(from, to)) throw new InvalidCafeteriaTransitionError(from, to);
  return to;
}

export interface CafeteriaCartLine {
  itemId: string;
  qty: number;
}

export interface CafeteriaMenuItem {
  id: string;
  outletId: string;
  name: string;
  pricePaise: Paise;
  veg: boolean;
  available: boolean;
}

/** Server-side cart total from the live outlet menu. Never trust a client price. */
export function priceCafeteriaCart(menu: CafeteriaMenuItem[], cart: CafeteriaCartLine[]): {
  lines: { item: CafeteriaMenuItem; qty: number; lineTotalPaise: Paise }[];
  grossPaise: Paise;
} {
  if (cart.length === 0) throw new Error("Add at least one item");
  const byId = new Map(menu.map((item) => [item.id, item]));
  const lines = cart.map((line) => {
    if (!Number.isInteger(line.qty) || line.qty < 1 || line.qty > 20) {
      throw new Error("Quantity must be a whole number from 1 to 20");
    }
    const item = byId.get(line.itemId);
    if (!item) throw new Error("That item is not on this counter menu");
    if (!item.available) throw new Error(`${item.name} is sold out`);
    return { item, qty: line.qty, lineTotalPaise: item.pricePaise * line.qty };
  });
  return { lines, grossPaise: lines.reduce((sum, line) => sum + line.lineTotalPaise, 0) };
}

export function nextPickupToken(sequence: number): string {
  if (!Number.isInteger(sequence) || sequence < 1) throw new Error("Pickup sequence must be a positive integer");
  return `C${String(sequence).padStart(3, "0")}`;
}
