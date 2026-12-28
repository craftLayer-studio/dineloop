# 0003: Staff confirm every real payment

Date: 2026-12-28. Status: accepted, until a payment gateway is connected.

## Context

No payment gateway is connected. A guest pays the restaurant directly: by UPI to the restaurant's own ID, by card on its machine, by cash or by bank transfer. The app cannot see whether the money arrived.

Before this release, a guest's tap marked the bill as paid. That is wrong at a real restaurant.

## Decision

- A guest's tap creates a payment row with status `pending` and gateway `manual`. The guest sees that staff will check it.
- Floor staff look at their own bank app, card machine or cash. They then confirm or refuse in the app.
- Only `succeeded` rows count as money. Reports ignore claims.
- When staff confirm, the amount on their screen is sent along. If the bill has changed, the server refuses.
- Each share can have one confirmed payment and one open claim. The database enforces this.
- Each confirmation and refusal is in the activity log with the person's name.
- A table can be freed without full payment. The unpaid amount is logged and no payment is recorded.
- In the demo a tap simulates success. The row says `simulated`, and the screen says so.

## Consequences

- The app never says that money arrived without a person who checked it.
- DineLoop never holds guest money and never sees a card number or UPI PIN.
- Staff have one more step for each payment. A careless person can still confirm money that did not come.
- There are no refunds in the app.
- A gateway can be added later as another way to move a row from `pending` to `succeeded`, by a signed message from the gateway and not by the browser.

## Other options

- **Connect a gateway now.** It needs a merchant account and keys for each restaurant. We have none, and we do not pretend to.
- **Trust the guest's tap.** Simple and wrong.

More in [PAYMENT-ARCHITECTURE.md](../PAYMENT-ARCHITECTURE.md).
