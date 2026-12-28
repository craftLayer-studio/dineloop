import { describe, expect, it } from "vitest";
import { canAddOutlet, hasFeature, outletLimit, PLAN_IDS, PLANS, subscriptionState, trialDaysLeft, trialEnd, TRIAL_DAYS, type Subscription } from "./plans";

const NOW = Date.UTC(2026, 11, 1);
const DAY = 86_400_000;
const trial: Subscription = { plan: "growth", status: "trialing", trialEndsAt: trialEnd(NOW) };

describe("plans", () => {
  it("charges less for a year than for twelve months", () => {
    for (const id of PLAN_IDS) expect(PLANS[id].yearly).toBeLessThan(PLANS[id].monthly * 12);
  });

  it("runs a trial by date, not by a stored flag", () => {
    expect(trialDaysLeft(trial, NOW)).toBe(TRIAL_DAYS);
    expect(subscriptionState(trial, NOW + 13 * DAY)).toBe("trialing");
    expect(subscriptionState(trial, NOW + TRIAL_DAYS * DAY)).toBe("trial_ended");
    expect(trialDaysLeft(trial, NOW + 20 * DAY)).toBe(0);
    expect(subscriptionState({ plan: "growth", status: "trialing" }, NOW)).toBe("trial_ended");
  });

  it("locks paid features when a plan lapses, but not while a payment is late", () => {
    expect(hasFeature(trial, "campaigns", NOW)).toBe(true);
    expect(hasFeature(trial, "campaigns", NOW + 15 * DAY)).toBe(false);
    expect(hasFeature({ plan: "growth", status: "past_due" }, "loyalty", NOW)).toBe(true);
    expect(hasFeature({ plan: "starter", status: "active" }, "loyalty", NOW)).toBe(false);
  });

  it("keeps a cancelled plan until the paid period ends", () => {
    const sub: Subscription = { plan: "pro", status: "cancelled", currentPeriodEnd: NOW + DAY };
    expect(subscriptionState(sub, NOW)).toBe("active");
    expect(subscriptionState(sub, NOW + 2 * DAY)).toBe("cancelled");
  });

  it("treats a plan as past due once the paid period is over, and keeps its features", () => {
    const paid = { plan: "growth", status: "active", currentPeriodEnd: NOW + DAY } as const;
    expect(subscriptionState(paid, NOW)).toBe("active");
    expect(subscriptionState(paid, NOW + 2 * DAY)).toBe("past_due");
    expect(hasFeature(paid, "loyalty", NOW + 2 * DAY)).toBe(true);
    expect(subscriptionState({ plan: "pro", status: "active" }, NOW)).toBe("active");
  });

  it("limits outlets by plan", () => {
    expect(outletLimit(trial, NOW)).toBe(1);
    expect(canAddOutlet({ plan: "pro", status: "active" }, 40, NOW)).toBe(true);
    expect(canAddOutlet({ plan: "pro", status: "cancelled" }, 1, NOW)).toBe(false);
  });
});
