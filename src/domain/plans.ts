/**
 * Plan catalogue and entitlements. Prices are the published ones (docs/05-pricing-and-revenue.md); change them
 * there first. The server checks entitlements before it acts, so hiding a menu entry is never the only gate.
 */
import type { Paise } from "./money";

export type PlanId = "starter" | "growth" | "pro";
export type BillingCycle = "monthly" | "yearly";
export type Feature = "campaigns" | "loyalty" | "multi_outlet";

/** Stored status. `trialing` ends by date, so read it through `subscriptionState`. */
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "cancelled";

export interface Plan {
  id: PlanId;
  name: string;
  monthly: Paise;
  yearly: Paise;
  perOutlet: boolean;
  /** null means no fixed limit: each extra outlet is charged. */
  maxOutlets: number | null;
  features: readonly Feature[];
}

export const PLANS: Record<PlanId, Plan> = {
  starter: { id: "starter", name: "Starter", monthly: 99_900, yearly: 999_900, perOutlet: false, maxOutlets: 1, features: [] },
  growth: {
    id: "growth",
    name: "Growth",
    monthly: 249_900,
    yearly: 2_499_900,
    perOutlet: false,
    maxOutlets: 1,
    features: ["campaigns", "loyalty"],
  },
  pro: {
    id: "pro",
    name: "Pro",
    monthly: 499_900,
    yearly: 4_999_900,
    perOutlet: true,
    maxOutlets: null,
    features: ["campaigns", "loyalty", "multi_outlet"],
  },
};

export const PLAN_IDS = Object.keys(PLANS) as PlanId[];
export const TRIAL_DAYS = 14;
const DAY_MS = 86_400_000;

export const trialEnd = (startedAt: number) => startedAt + TRIAL_DAYS * DAY_MS;

export interface Subscription {
  plan: PlanId;
  status: SubscriptionStatus;
  trialEndsAt?: number;
  currentPeriodEnd?: number;
}

export type SubscriptionState = "trialing" | "trial_ended" | "active" | "past_due" | "cancelled";

export function subscriptionState(sub: Subscription, now: number): SubscriptionState {
  if (sub.status === "trialing") return sub.trialEndsAt !== undefined && sub.trialEndsAt > now ? "trialing" : "trial_ended";
  // A cancelled plan stays usable until the period that was paid for runs out.
  if (sub.status === "cancelled" && sub.currentPeriodEnd !== undefined && sub.currentPeriodEnd > now) return "active";
  // Plans are switched on by hand with the date they are paid until, so nothing else ends them.
  if (sub.status === "active" && sub.currentPeriodEnd !== undefined && sub.currentPeriodEnd <= now) return "past_due";
  return sub.status;
}

export function trialDaysLeft(sub: Subscription, now: number): number {
  if (subscriptionState(sub, now) !== "trialing") return 0;
  return Math.ceil((sub.trialEndsAt! - now) / DAY_MS);
}

/**
 * Whether a paid feature is on. When a plan lapses only the paid extras lock: guests can still order, and
 * nothing is deleted. `past_due` keeps features while the owner sorts out the payment.
 */
export function hasFeature(sub: Subscription, feature: Feature, now: number): boolean {
  const state = subscriptionState(sub, now);
  if (state === "trial_ended" || state === "cancelled") return false;
  return PLANS[sub.plan].features.includes(feature);
}

export function outletLimit(sub: Subscription, now: number): number | null {
  const state = subscriptionState(sub, now);
  if (state === "trial_ended" || state === "cancelled") return 1;
  return PLANS[sub.plan].maxOutlets;
}

export function canAddOutlet(sub: Subscription, outlets: number, now: number): boolean {
  const limit = outletLimit(sub, now);
  return limit === null || outlets < limit;
}
