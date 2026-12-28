# DineLoop pitch guide

Use this tomorrow. Live demo: [https://dineloop.craftlayer.store](https://dineloop.craftlayer.store)

Pitch length: **12 minutes** plus questions. One laptop for staff screens, one phone for the guest.

## What you are selling

DineLoop is QR ordering for Indian restaurants, cafes and campus cafeterias.

A guest scans the code on the table, orders in the browser, and pays by UPI. The kitchen cooks from the same slip. After a paid visit, a guest who opts in can come back through loyalty and WhatsApp offers.

The line to open with:

> The QR on the table is the menu. The kitchen cooks from the same slip. The owner keeps the guest.

## Before you walk in

1. Open the live site on the laptop and confirm the landing loads.
2. Charge the phone. Use mobile data if the room Wi-Fi is weak.
3. Keep two browser windows: guest phone, staff laptop.
4. Do not complete a real UPI payment. The demo UPI ID is fake.
5. Say this once, early: Juniper Kitchen and North Campus Canteen are made-up. Payments and WhatsApp are simulated. Orders and bills are stored.

If the site is down, use the local app only if you already started it. Do not debug in the room.

## Who is in the demo

| Role | Name | Phone | Opens |
| --- | --- | --- | --- |
| Owner | Ananya Rao | 98000 00001 | `/owner` |
| Manager | Vikram Joshi | 98000 00002 | `/staff` |
| Waiter | Ravi Kumar | 98000 00003 | `/staff` |
| Kitchen | Imran Shaikh | 98000 00004 | `/kitchen` |

Staff sign-in is phone OTP. In the demo the code is shown on screen. Landing links such as `/login?as=kitchen&next=/kitchen` skip the phone step.

Cafeteria member codes:

| Code | Who | Benefit |
| --- | --- | --- |
| `EMP001` | Asha Demo | Staff meal, fully covered up to the daily cap |
| `STU014` | Rohan Demo | Student meal, 50% covered |
| `VIS001` | Campus guest | Pays the full counter price |

## 12-minute run of show

### 0:00 — The problem (1 min)

Say:

- Waiters are short. Tables wait for the menu, then the bill.
- Aggregators keep the guest. The owner cannot see who comes back.
- Campus canteens have the same queue, plus meal benefits.

Do not open with features. Open with Saturday night.

### 1:00 — Landing and table order (3 min)

1. Open `/`. Point at the plated dish, the guest menu card, the kitchen slip.
2. Tap **Order at table T1** on the phone.
3. Add Paneer Tikka and Butter Naan. Show veg mark, spice, allergens, half/full, rupee price.
4. Place the order. Stay on the guest page so they can see the slip.

Say: no app, no account, one-handed on a mid-range Android.

### 4:00 — Kitchen and floor (3 min)

1. On the laptop open **Open the kitchen** from the landing page.
2. Show the ticket by station, timer, late flag. Start the item, then mark ready.
3. Open the waiter floor. Confirm, serve, or take cash if asked.

Say: the guest, the waiter and the kitchen are looking at the same slip.

### 7:00 — Pay and come back (2 min)

1. On the phone open Bill. Show GST, tip, split.
2. Tap UPI only to show the flow. **Do not complete payment.**
3. If time: optional phone capture, two unticked consent boxes, stamp or spin.

Say: marketing WhatsApp goes only to guests who ticked offers. STOP opts out.

### 9:00 — Owner desk (2 min)

1. `/login?as=owner&next=/owner`
2. Today, menu, customers, campaigns, QR sheet.
3. Point at the campaign outbox. Messages never reach a real phone in this demo.

### 11:00 — Campus, if the room cares (1 min)

1. `/cafeteria`
2. Order idli with `STU014`. Show the pickup token.
3. Kitchen queue: `/login?as=kitchen&next=/cafeteria/queue`

If the buyer is a restaurant only, skip this and go to price.

### 12:00 — Price and ask

| Plan | Monthly | Yearly | For |
| --- | --- | --- | --- |
| Starter | ₹999 | ₹9,999 | QR, kitchen display, waiter, basic CRM, 1 outlet |
| Growth | ₹2,499 | ₹24,999 | Adds WhatsApp, loyalty, games, GST billing |
| Pro | ₹4,999 / outlet | ₹49,999 / outlet | Inventory, multi-outlet, POS links |

Setup with printed standees: ₹4,999, waived on annual Growth.

Close with: **14-day pilot on their real menu.** Ask for table count, city, and whether they already run a POS.

The commercial line from the product notes: Growth pays for itself with about one extra table a week. That is an estimate, not a measured result. Say so.

## What is real in the demo

Real: orders, kitchen display, bills, customer list, consent records, campaign outbox, Postgres.

Simulated: UPI charge, WhatsApp delivery, restaurant names, staff, diners, phone numbers.

Do not say the demo takes live payments or sends live WhatsApp.

## Questions you will get

**Do guests need an app?**  
No. The QR opens the menu in the browser.

**Will this replace Petpooja?**  
Starter can sit beside a POS. Growth covers ordering plus marketing. Pro is the multi-outlet path. Do not promise aggregator sync in the live demo; that is a Pro item and not on the demo screens.

**What about DPDP?**  
Phone capture is optional. Two separate unticked boxes. Marketing only with consent. One-tap opt-out.

**Can the kitchen use a TV?**  
Yes. The kitchen display is a web page. Dark theme, large tickets, readable from the pass.

**Hindi menu?**  
Planned. The body font already supports Devanagari. Do not claim a Hindi UI is live.

**Campus meal cards?**  
First slice is live in the demo: counters, member codes, pickup tokens, institution report.

## If something breaks

| Symptom | What to do |
| --- | --- |
| Landing shows setup message | Database is empty. Stop and use screenshots. |
| Table QR 404 | Open `/` again and tap a table tent. Tokens rotate if someone re-issues QR codes. |
| Staff link asks for a phone | Use `/login`, pick the demo account, use the code on screen. |
| Kitchen empty | Place a fresh order from T1, then refresh kitchen. |
| UPI app opens | Cancel. Tell the room the ID is a demo ID. |

## Leave-behind

- Live demo: https://dineloop.craftlayer.store
- Cafeteria: https://dineloop.craftlayer.store/cafeteria
- Email: dineloop@craftlayer.store
- Studio: https://craftlayer.store

Print this page or keep it on the laptop. Do not read it aloud.
