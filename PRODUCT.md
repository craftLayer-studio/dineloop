# DineLoop product brief (design input)

Last checked against the code: 28 December 2026. The full requirements are in [docs/PRODUCT-REQUIREMENTS.md](docs/PRODUCT-REQUIREMENTS.md).

## What it is

QR table ordering for Indian restaurants and cafes, with a way to bring guests back. A guest scans the code on the table, orders and gets the bill on their phone. Staff confirm the order and the payment. A guest can save a number to collect a stamp, and agree to offers. Staff, kitchen and owner each have a live screen. Many businesses use the same app, each with its own data.

## Who uses it

| User | Context | What they need from the screen |
| --- | --- | --- |
| Guest | One hand, a mid-range Android phone, slow 4G, sometimes bright light | Find a dish fast, see the price in rupees, order without an app or account, pay, never feel tricked into sharing a number |
| Waiter | Walking between tables with a phone or shared tablet | Who is waiting, what to confirm, what to serve, what to collect |
| Cashier | At the counter | Open bills and how each share was paid |
| Kitchen | A tablet or wall screen near the pass, heat and glare, read from two metres | Large tickets by station, late ones first, one tap to start and finish |
| Owner, manager | Laptop or phone after service | Today's figures, whether guests come back, the menu, the team |
| New owner | Laptop, one evening, no help | One next step at a time until the outlet is open |
| Visitor | Phone, from a link | Understand it in one screen and try it in one tap |

## Jobs and what to measure

- A guest orders and pays at the table. Measure: share of seated tables that order by phone.
- A new owner opens the outlet. Measure: days from sign-up to the first paid order.
- A paid visit becomes a second visit. Measure: repeat rate, coupons used.
- The owner sees what happened. Measure: how often Today and Reports are opened.

None of these is measured on real restaurants yet.

## Constraints

- India first: rupees to the paisa, GST on the bill, UPI first. English only today. The fonts cover Devanagari.
- Consent: the number is optional, with a notice and two separate, unticked boxes. Offers only to guests who agreed. One tap to stop.
- Payment: a guest's tap never closes a bill at a real restaurant. The screen must say who checks the money.
- Honesty: the demo's people and figures are labelled as made up. Simulated payments and messages say so on the button or beside it. What is not built is never shown as included.
- A lapsed plan pauses extras. It never blocks service.
- Platform: Next.js on Cloudflare Workers, Astryx components, `dineloop` theme.

## Surfaces

| Register | Pages | Goal |
| --- | --- | --- |
| Persuade | `/`, `/features`, `/solutions`, `/pricing`, `/security`, `/demo`, `/contact` and the legal pages | One tap into a working demo, or a sign-up |
| Start | `/auth/*`, `/app`, `/app/new`, `/owner/setup`, `/invite/{code}` | One clear next step |
| Order | `/t/{code}`, `/c/{code}` | Done with one thumb |
| Serve | `/staff`, `/kitchen`, `/cafeteria/queue` | The next action first, readable at a distance |
| Manage | `/owner/*`, `/institution`, `/account` | One main figure per tile, words before charts |

The visual system for these is in [DESIGN.md](DESIGN.md).
