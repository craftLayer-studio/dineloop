# DineLoop vision

Last checked against the code: 28 December 2026.

## In one sentence

Run your restaurant, serve guests faster, own your customer relationships and grow your revenue from one platform.

## The problem

- On a busy evening guests wait for the menu, for the waiter and for the bill.
- The kitchen works from paper slips or shouted orders.
- When a guest leaves, the restaurant does not know who it was. If the guest came from a delivery app, the app knows.

The background, with sources, is in [02-problems-and-benefits.md](02-problems-and-benefits.md) and [04-market-research.md](04-market-research.md).

## The idea

One order slip runs the whole table. The guest writes it on their phone, the waiter confirms it, the kitchen cooks from it and it becomes the bill. After the visit, a guest who agrees can be invited back.

## What we are, and what we are not

DineLoop works beside the restaurant's current billing system. It does not ask an owner to replace a POS on the first day. There is no link to a POS today, so the two run side by side by hand.

DineLoop does not hold guests' money. A guest pays the restaurant's own UPI ID, or pays by cash or card at the counter, and staff confirm it.

DineLoop takes no commission on orders. Revenue comes from the subscription. See [PRICING-AND-REVENUE.md](PRICING-AND-REVENUE.md).

## Who it is for

| Group | Fit today |
| --- | --- |
| Independent restaurants and cafes with table service | Best fit. Every screen exists. |
| Bars, pubs and breweries | Works for table service. No age check, no tabs that stay open over several bills. |
| Quick service and food courts | Weak fit. One shared code at a counter puts everyone on the same bill. |
| Cloud kitchens | Weak fit. There is no online ordering page for delivery or pickup. |
| Groups with several outlets | Several outlets under one business work. There is no shared menu and no combined report. |
| College and company canteens | A working demo with one made-up campus. A real campus cannot be set up yet. |

India comes first: rupees, GST, UPI, FSSAI marks and Indian mobile numbers are built in. The screens are in English only.

## Principles

1. **The guest owes us nothing.** No app, no account, no phone number to order.
2. **A person confirms.** A waiter confirms each order and staff confirm each payment. A tap on a guest's phone never closes a bill at a real restaurant.
3. **The restaurant owns its data.** One business can never read another's. The database enforces this, not only the screens.
4. **Consent is a choice.** Bill messages and offers are two separate, unticked boxes.
5. **Nothing is taken away.** When a plan ends, ordering keeps working and no data is deleted. Only the extras pause.
6. **Say what is simulated.** Demo payments and demo messages are always labelled.

## Where we are

The core loop runs from scan to paid bill, for more than one business at a time, and is covered by automated tests. It is not proven in a real restaurant yet. There are no measured customer results.

The biggest gaps before a wide launch are online payment, real WhatsApp sending and subscription checkout. All three need outside accounts. The exact state of each item is in [IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md), and the order of work is in [PRODUCT-ROADMAP.md](PRODUCT-ROADMAP.md).
