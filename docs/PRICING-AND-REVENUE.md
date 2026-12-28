# Pricing and revenue

Last checked against the code: 28 December 2026. The prices on the site come from `src/domain/plans.ts`.

## Published plans

| | Starter | Growth | Pro |
| --- | --- | --- | --- |
| Per month | ₹999 | ₹2,499 | ₹4,999 per outlet |
| Per year | ₹9,999 | ₹24,999 | ₹49,999 per outlet |
| Outlets | 1 | 1 | Several, each one charged |
| QR ordering, floor, kitchen | Yes | Yes | Yes |
| Bill with GST, tip and split | Yes | Yes | Yes |
| Guest list with consent, low-rating follow-up | Yes | Yes | Yes |
| Reports and CSV | Yes | Yes | Yes |
| Staff roles and activity log | Yes | Yes | Yes |
| Tables, orders and staff | No limit | No limit | No limit |
| Stamps and the wheel | | Yes | Yes |
| Campaigns | | Yes, once WhatsApp is connected | Yes, once WhatsApp is connected |
| More than one outlet | | | Yes |

Prices are before 18% GST. Growth with GST is ₹2,948.82 a month.

There is no commission on orders. Guests pay the restaurant directly.

## Trial and what happens after it

- 14 days of Growth, no card.
- When the trial or a plan ends, ordering, kitchen, bills, reports and all data stay.
- Stamps, the wheel, campaigns and adding outlets pause until a plan is active.
- If a payment is late, the extras stay on while the owner sorts it out.
- A cancelled plan runs until the end of the period that was paid for.

The server checks this on each request. Tests: `src/domain/plans.test.ts` and `src/server/store/organizations.test.ts`.

## How a plan starts today

There is no checkout. **Ask for Growth** on the Plan page opens an email. After payment, the plan is switched on by hand. Steps: [PLATFORM-ADMIN-GUIDE.md](PLATFORM-ADMIN-GUIDE.md). The planned design is in [SUBSCRIPTION-BILLING.md](SUBSCRIPTION-BILLING.md).

## What we do not sell yet

The older plan in [05-pricing-and-revenue.md](05-pricing-and-revenue.md) lists more than the product has. Do not sell these as working: WhatsApp sending, bill on WhatsApp, POS links, kitchen printing, inventory, recipe costs, online delivery orders, combined outlet reports, staff attendance.

That page also limits Starter to 2,000 guests. The code has no such limit.

## Ideas that are not decided

These come from the older plan. They are not on the site and not in the code. Treat them as guesses to test.

| Idea | Amount in the older plan |
| --- | --- |
| Setup, menu entry, training and printed table codes | ₹4,999 once, free with a yearly Growth or Pro plan |
| WhatsApp offer message | ₹1.10 each |
| WhatsApp bill message | ₹0.20 each |
| Campaigns written for the owner | ₹2,999 a month |
| Extra outlet on Growth | ₹1,999 a month |

If you offer the setup fee to someone, write it in the offer. Do not say it is a published price.

## Revenue

There is no revenue data. No paying customer is recorded in this repository.

The older plan estimates income per outlet, cost to win a customer and three 12-month outcomes. Every figure there is an estimate made before the first sale. Do not quote one without the word "estimate".

What to measure from the first pilot:

1. Days from sign-up to the first paid order.
2. Share of seated tables that order by phone.
3. Share of paying guests who leave a number, and share who agree to offers.
4. Share of trials that start a plan.
5. Hours of help per outlet per month.

## Changing a price

1. Write down why in an [architecture decision record](ADR/) or in this page.
2. Change `src/domain/plans.ts` and its test.
3. Change this page.
4. Decide what existing customers pay, and tell them before anything changes.
