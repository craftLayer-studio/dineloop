# Subscription and billing

What a restaurant pays DineLoop. For what a guest pays the restaurant, see [PAYMENT-ARCHITECTURE.md](PAYMENT-ARCHITECTURE.md).

**Status.** Plans, the trial and the locks are implemented and tested. Taking money for a plan is not: there is no checkout, no invoice and no automatic renewal. **Blocked by external credentials** (a payment provider), and tax invoices need an accountant's review.

## Plans

The catalogue is `src/domain/plans.ts`. Prices are without GST. The public price page and the plan screen read the same list.

| | Starter | Growth | Pro |
|---|---|---|---|
| Month | ₹999 | ₹2,499 | ₹4,999 per outlet |
| Year | ₹9,999 | ₹24,999 | ₹49,999 per outlet |
| Outlets | 1 | 1 | No fixed limit |
| Table ordering, kitchen, floor, bills, reports, customer list, reviews | Yes | Yes | Yes |
| Loyalty stamps and the reward wheel | No | Yes | Yes |
| Campaigns | No | Yes, once WhatsApp is connected | Yes, once WhatsApp is connected |
| More than one outlet | No | No | Yes |

`docs/05-pricing-and-revenue.md` lists more for each plan. That is the business plan, not what is built. [IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md) has the real state.

## The trial

Every new business starts with 14 days of Growth. No card is asked for. The trial ends by its date. No job has to run.

## States

`subscriptions.status` holds one of four values. `subscriptionState()` combines it with the dates.

| Stored status | Dates | What the owner sees | Paid features |
|---|---|---|---|
| `trialing` | `trial_ends_at` in the future | Free trial, with the days left | On |
| `trialing` | `trial_ends_at` has passed | Trial ended | Off |
| `active` | `current_period_end` in the future, or none | Active | On |
| `active` | `current_period_end` has passed | Payment due | On |
| `past_due` | Any | Payment due | On |
| `cancelled` | `current_period_end` in the future | Active | On until that date |
| `cancelled` | No date, or it has passed | Cancelled | Off |

> **An unpaid plan keeps its features.** After `current_period_end` the owner sees "Payment due", but nothing locks until someone sets the plan to `cancelled` by hand. A plan without an end date stays active.

## What locks when a plan lapses

- Loyalty stamps, the reward wheel, campaigns and adding outlets stop.
- Guests can still scan, order and pay. Kitchen, floor, menu, tables, reports and the customer list keep working.
- Outlets that exist keep working, even when there are more than the plan allows. Only adding one is refused.
- Nothing is deleted. Everything comes back when a plan is on again.

The server checks this for each action (`requireFeature`, `featureOn`, `canAddOutlet`) and answers 402. Hiding a menu entry is never the only lock.

## Starting a plan today

1. The owner opens `/owner/plan` and taps "Ask for Growth". This opens an email to `dineloop@craftlayer.store`.
2. Someone answers with how to pay, and receives the money outside DineLoop.
3. Someone switches the plan on in the database. The steps are in [PLATFORM-ADMIN-GUIDE.md](PLATFORM-ADMIN-GUIDE.md#switch-a-plan-on).

The plan screen tells owners exactly this. Only the owner role can ask for a plan. Delivery of mail to that address has not been confirmed.

## What automatic billing needs

- A provider account for recurring payments (UPI AutoPay, cards) with its keys and webhook secret.
- Webhooks that are checked, stored once, and change `status` and `current_period_end`. A click in the browser must never do that.
- Reminders before a trial or period ends, and a rule for how long `past_due` keeps the features on. Today there is no limit.
- Tax invoices with a number series, GSTIN, SAC code and the right split of CGST, SGST and IGST. An accountant has to approve them.
- Changing a plan in the middle of a period, extra outlets, and refunds, as written on the public refunds page.
