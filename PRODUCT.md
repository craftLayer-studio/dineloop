# DineLoop product brief (design input)

## What it is

QR table ordering for Indian restaurants and cafes, with a guest-return layer on top. A guest scans the code on the table, orders and pays from their phone, and can leave with a loyalty stamp, a spin-the-wheel coupon for the next visit and an opt-in for WhatsApp offers. Staff, kitchen and owner each get a live screen.

## Who uses it

| User | Context | What they need from the screen |
| --- | --- | --- |
| Guest | One-handed on a mid-range Android phone, at a table, often on slow 4G, sometimes in bright light | Find a dish fast, see the price in rupees, order without an app or account, pay by UPI, never feel tricked into sharing a number |
| Waiter | Moving between tables with a phone or a shared tablet | Who is waiting, which orders to confirm, what is ready to serve |
| Kitchen | Wall-mounted screen or tablet near the pass, heat and glare, read from a distance | Big tickets by station, oldest first, a clear late flag, one tap to start and bump |
| Owner | Laptop or phone after service | Today's numbers, whether guests come back, who to win back, the menu, QR codes |

## Jobs and metrics

- Guest orders and pays at the table (activation: share of seated tables that place an order).
- Paid visit becomes a returning guest (retention: repeat rate, coupon redemptions, campaign revenue).
- Owner sees the loop working (revenue: collected, campaign revenue).

## Constraints

- India first: INR with paise precision, GST on the bill, UPI as the default payment.
- DPDP: phone capture is optional, with a notice and two separate, unticked opt-ins; marketing only to consented customers; one-tap opt-out.
- Demo honesty: the demo restaurant, people and numbers are made up and labelled; payments and messages are simulated.
- Platform: Next.js on Cloudflare Workers; Astryx components with the `dineloop` theme.

## Surfaces

- Persuade: the landing page (`/`). Goal: one tap into a working demo.
- Operate: guest table page (`/t/{token}`), floor (`/staff`), kitchen (`/kitchen`), owner screens (`/owner/*`), sign-in.
