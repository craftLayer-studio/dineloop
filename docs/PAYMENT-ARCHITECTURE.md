# Payment architecture

**Status of online payments: Blocked by external credentials.** DineLoop is not connected to a payment gateway. It never receives, holds or moves money. A guest pays the restaurant directly, and staff record that the money arrived.

## How a bill is paid today

1. A guest or a member of staff makes the bill. The server computes it from the orders: subtotal, coupon, GST, tip. It then splits the total into 1 to 20 shares that add up exactly. All amounts are whole paise.
2. The guest opens their own UPI app through a `upi://pay` link to the outlet's UPI ID, or pays by cash, card or transfer at the counter.
3. The guest taps "I have paid". This stores a payment with status `pending`. The bill calls it a **claim**. Nothing counts as paid yet.
4. Staff look at their own bank or UPI app. They confirm the claim or refuse it. Confirming sets `succeeded` and stores who confirmed. Refusing sets `failed`, and the guest can try again.
5. Once every share is confirmed, the visit closes, the table is free, and stamps and coupons are settled.

Staff can also confirm a share that nobody claimed, for example cash at the table.

| `payments.status` | Meaning | Counts as sales |
|---|---|---|
| `pending` | The guest says they paid | No |
| `succeeded` | Staff confirmed it, or the demo simulated it | Yes |
| `failed` | Staff did not find the money | No |

| `payments.gateway` | Meaning |
|---|---|
| `manual` | A real outlet. A person confirmed or will confirm |
| `simulated` | The demo restaurant only |

`gateway_ref` is empty in every row. It is there for a gateway's payment id.

## The demo is different

The demo restaurant has `is_demo = true`. There a tap on "Mark paid (simulated)" sets `succeeded` at once, with gateway `simulated`, so one person can show the whole visit. The screen says that nothing is charged. A real outlet can never take this path: `payShare` reads the flag from the database, not from the request.

## What protects the record

| Risk | Protection |
|---|---|
| A guest marks their own bill as paid | A guest request can only create a claim at a real outlet |
| Two taps, or two members of staff, settle one share twice | The visit row is locked. Two unique indexes allow one `pending` and one `succeeded` payment per share |
| Another phone splits the bill again while someone pays | The request carries the amount that was on the screen. If the share has changed, the answer is 409 with the new amount |
| The bill changes after someone paid | Tip and split are locked as soon as one share is paid or claimed |
| Someone without the right confirms a payment | The route needs `payments:collect`. Owners, admins, managers, branch managers, cashiers and waiters have it |
| Nobody knows who confirmed | `payments.confirmed_by` and a row in the activity log, written in the same transaction |
| A row disappears | The application role cannot delete payments |

DineLoop never asks for a card number, a UPI PIN or a bank password, and has no column for them.

## Closing a table without payment

Guests sometimes leave without ordering or paying. "Free table" closes the visit and marks nothing as paid. It is refused while an order is open or a claim waits. The activity log stores the unpaid amount. A coupon of that visit can be used again, unless it covered the whole bill.

## Campus counters

A campus order has a price, a subsidy and the part the diner pays at the counter. Staff with `payments:collect` confirm that part, which sets `counter_paid_at`. The subsidy is a record in `subsidy_ledger`, not a wallet: no money is stored for anyone. Wallets, stored value and settlement between vendors are not built, and need approval by a payment provider, a lawyer and an accountant first.

## Known limits

- Staff can confirm money that never came. DineLoop cannot check a bank account.
- There is no undo in the app after a confirmation, and no refunds. The manual correction is in [RUNBOOK.md](RUNBOOK.md#a-payment-was-confirmed-by-mistake).
- The bill is an order summary. It is not a GST tax invoice: it has no invoice number series.
- An email for a receipt can be stored with a bill, but no email is sent.

## What a gateway needs

Nothing below exists in the code.

**From outside:** a merchant account for each restaurant, or an approved marketplace arrangement, with a provider such as Razorpay or Cashfree. That includes their identity checks. Then API keys and a webhook secret per environment, and a test account for staging. Someone has to decide who pays the fee and how refunds work.

**In the code:**

1. A third value for `gateway`, and an adapter with two functions: create an order for one share, and read a webhook.
2. The server creates the gateway order from the amount in the database, never from the amount in the request.
3. A webhook route that checks the provider's signature over the raw body before it reads anything. A return to the site from the payment page changes nothing.
4. The webhook sets `succeeded` only when the order id, amount and currency match the stored `pending` payment. It stores the provider's payment id in `gateway_ref`.
5. A table of handled event ids, so that an event sent twice counts once.
6. Payments that arrive after the visit was closed or staff took cash. They need a refund and a notice to staff.
7. A daily comparison of the provider's list with the `payments` table.
8. Tests with recorded events: good, wrong signature, wrong amount, repeated, late.

Until the keys exist, keep the manual flow. It stays useful afterwards for cash.

## Where it is in the code

`src/domain/bill.ts` (rules), `src/server/store/table-service.ts` (`prepareBill`, `payShare`, `collectPayment`, `rejectPayment`, `staffBill`, `closeVisit`), `src/domain/upi.ts` (UPI link), `src/server/store/payments.test.ts` (tests). Fees for DineLoop itself are in [SUBSCRIPTION-BILLING.md](SUBSCRIPTION-BILLING.md).
