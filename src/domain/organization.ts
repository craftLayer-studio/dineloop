/** Business profile checks and the steps an outlet goes through before guests can order. */

export const BUSINESS_CATEGORIES = {
  restaurant: "Restaurant",
  cafe: "Cafe or coffee shop",
  qsr: "Quick service",
  bar: "Bar, pub or brewery",
  cloud_kitchen: "Cloud kitchen",
  food_court: "Food court",
  hotel: "Hotel or hospitality group",
} as const;
export type BusinessCategory = keyof typeof BUSINESS_CATEGORIES;

export function isBusinessCategory(value: unknown): value is BusinessCategory {
  return typeof value === "string" && Object.hasOwn(BUSINESS_CATEGORIES, value);
}

const GSTIN_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** Format and check digit of a GSTIN. It does not prove the number is registered. */
export function isValidGstin(value: string): boolean {
  if (!GSTIN_RE.test(value)) return false;
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const product = GSTIN_CHARS.indexOf(value[i]) * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(product / 36) + (product % 36);
  }
  return GSTIN_CHARS[(36 - (sum % 36)) % 36] === value[14];
}

/** FSSAI licence and registration numbers are 14 digits. */
export const isValidFssai = (value: string) => /^\d{14}$/.test(value);

export const isValidPin = (value: string) => /^[1-9]\d{5}$/.test(value);

export type OutletStatus = "draft" | "published";

export interface OutletSetup {
  status: OutletStatus;
  hasAddress: boolean;
  dishes: number;
  tables: number;
  hasUpi: boolean;
  teamSize: number;
}

export type SetupStepId = "profile" | "menu" | "tables" | "payments" | "team";

export interface SetupStep {
  id: SetupStepId;
  title: string;
  description: string;
  href: string;
  done: boolean;
  /** Needed before the outlet can be published. */
  required: boolean;
}

/** Steps are derived from saved data, so setup can stop at any point and resume later. */
export function setupSteps(o: OutletSetup): SetupStep[] {
  return [
    {
      id: "profile",
      title: "Outlet details",
      description: "Address, phone and GST percent for the bill.",
      href: "/owner/settings",
      done: o.hasAddress,
      required: true,
    },
    {
      id: "menu",
      title: "Menu",
      description: o.dishes > 0 ? `${o.dishes} dishes saved.` : "Paste a price list or add dishes one by one.",
      href: "/owner/menu",
      done: o.dishes > 0,
      required: true,
    },
    {
      id: "tables",
      title: "Tables and QR codes",
      description: o.tables > 0 ? `${o.tables} tables saved.` : "Add each table, then print its code.",
      href: "/owner/qr",
      done: o.tables > 0,
      required: true,
    },
    {
      id: "payments",
      title: "UPI ID",
      description: "Guests pay this UPI ID. Skip it to take cash and card at the counter only.",
      href: "/owner/settings",
      done: o.hasUpi,
      required: false,
    },
    {
      id: "team",
      title: "Team",
      description: "Invite waiters, kitchen and managers with their own sign-in.",
      href: "/owner/team",
      done: o.teamSize > 1,
      required: false,
    },
  ];
}

export function canPublish(o: OutletSetup): boolean {
  return setupSteps(o).every((step) => step.done || !step.required);
}
