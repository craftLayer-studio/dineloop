# Product requirements

Last checked against the code: 28 December 2026.

This page says what each part of DineLoop must do and what it does today. **Built** means the code and its screen exist. **Missing** means no screen and no code. For test evidence see [IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md).

## People

| Person | Uses | Needs |
| --- | --- | --- |
| Guest | Own phone, one hand, often on a slow network | Find a dish, see the price, order without an account, pay, never feel tricked into giving a number |
| Waiter | Phone or shared tablet | Who is waiting, what to confirm, what to serve, what to collect |
| Cashier | Counter screen | Open bills, what was paid and how |
| Kitchen | Tablet or TV near the pass | Large tickets by station, late ones first, one tap to start and finish |
| Owner or manager | Laptop or phone | Today's figures, the menu, the team, who comes back |
| Accountant, marketing | Laptop | Only the figures, or only the guests |

## Rules that apply everywhere

1. Money is a whole number of paise. No decimals are stored.
2. The server works out every price, discount, tax and total. It never trusts an amount from the browser.
3. Every request finds its business from the signed-in person or the table code. An ID sent by the browser is never enough.
4. The server checks the role on every request. A hidden button is not protection.
5. A payment is recorded only by staff who collect it. The demo restaurant is the only exception, and it says "simulated".
6. No offer goes to a guest who did not agree to offers.
7. Past orders keep the price they were placed at.

## Modules

### A. Accounts and businesses

- **Built:** sign up with name, email and password; sign in; password reset; sign out on this device or on all devices; create a business; up to five businesses per account; switch outlet; invite by link; join; change or remove access; activity log; plan page.
- **Built, with a limit:** the email is not checked at sign-up. It is checked with a code when someone joins a team.
- **Missing:** two-step sign-in, phone sign-in for real staff, account deletion, business deletion, full data export, billing history, invoices.

### B. Onboarding

- **Built:** business name, type, city; address, PIN, phone, FSSAI number; legal name and GSTIN with a check of the last digit; GST percent; UPI ID; menu; tables and codes; team; preview; publish; take back to draft. Progress is worked out from saved data, so an owner can stop and return.
- **Missing:** logo, cover image, cuisine, opening hours, weekly holidays, service charge, time zone and currency. The time zone is fixed to India and the currency to rupees.

### C. Guest menu

- **Built:** table code, menu by category, veg filter, allergen filter, spice level, sizes, note for the kitchen, deals, sold-out dishes, shared table visit, live order status, time estimate, call waiter, ask for the bill, coupon, tip, equal split, stamps, review.
- **Missing:** search, add-ons and modifiers, combos, scheduled menus, restaurant logo and colours, dish photos for real restaurants, split by item or by custom amount, Hindi.

### D. Service

- **Built:** floor with table states, calls, confirm or cancel an order, mark served, make the bill for a table, collect a share, confirm or refuse a payment the guest reported, free a table.
- **Missing:** sections, merging and moving tables, waiter assignment, changing a placed order, reservations, walk-in list, shifts, day opening and closing.

### E. Kitchen

- **Built:** five fixed stations, status per dish and per order, timer against the preparation time, late tickets first, notes, one button to move the whole order.
- **Missing:** own stations, sound, recall of a finished ticket, printed tickets, speed reports.

Screens ask the server for changes every 2.5 seconds while they are open. There is no push connection.

### F. Billing

- **Built:** subtotal, coupon, GST percent, tip, total, equal split up to 20 people, cash, UPI and card recorded by staff with the name of the person.
- **Missing:** service charge, refunds, partial refunds, void with reason, credit notes, bill history search, day-end closing, emailed or printed receipts.
- **Needs a professional:** the invoice format and GST treatment have not been reviewed by an accountant.

### G. Payments

- **Built:** a UPI link with the amount filled in, "I have paid", staff confirm or refuse.
- **Missing:** any payment provider, card payment online, provider confirmation, refunds, settlement records. See [PAYMENT-ARCHITECTURE.md](PAYMENT-ARCHITECTURE.md).

### H. Guests and consent

- **Built:** optional number, two separate consents, history of each consent, segments (new, regular, lapsed), visits, spend, last visit, stamps, record a STOP, opt-out link.
- **Missing:** profile page, notes, search, export and deletion of one guest, proof that the number belongs to the person who typed it.

### I. Messages

- **Built:** message interface with a simulated sender for the demo. A real restaurant is told that WhatsApp is not connected, and the server refuses to send.
- **Missing:** a real sender, templates approved by Meta, delivery status, prepaid credits. See [WHATSAPP-INTEGRATION.md](WHATSAPP-INTEGRATION.md).

### J. Loyalty

- **Built:** one stamp per paid visit, ₹150 off after five, one spin per paid visit, coupons valid for 30 days, one use per coupon.
- **Missing:** changing the rules or the chances, points, tiers, birthdays, referrals.

### K. Campaigns

- **Built:** four templates, audience by segment, percent or rupee offer, preview, count of people who agreed, own coupon per guest, results with revenue from used coupons.
- **Missing:** scheduling, limits on how often a guest is contacted, cost estimate.

### L. Inventory and recipes

- **Missing** in full.

### M. Several outlets

- **Built:** several outlets on Pro, own menu, tables and settings for each, staff limited to one outlet or allowed in all.
- **Missing:** shared menu, combined report, comparison, several brands on screen.

### N. Campus canteens

- **Built, for the demo campus:** counters, campus ID, meal rules with a daily cap, pickup token, counter queue, payment at the counter, record of what the institution owes, report of the day, members.
- **Missing:** setting up a campus, sign-in for members, vendor reports, settlement. Wallets and settlement must not be built before the legal and accounting checks.

### O. Reports

- **Built:** today, last 7, 30 and 90 days, average bill, GST, tips, discounts, payment methods, top dishes, CSV download, definitions on the page.
- **Missing:** table turnover, share of QR orders, kitchen speed, outlet comparison.

## Out of scope for now

Delivery, listing on delivery apps, holding guests' money, and lending or credit of any kind.
