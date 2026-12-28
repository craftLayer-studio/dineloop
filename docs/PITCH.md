# DineLoop pitch script

For the pitch on **29 December 2026**. It takes 12 minutes, plus questions.

You need one laptop for the staff screens and one phone for the guest. Lines that start with **Say** are written to be read aloud. Read them as they are if you are nervous. Nobody will mind.

Every screen has an **If it fails** line. Use it and keep moving.

## The night before: is the new version live?

Open [dineloop.craftlayer.store/demo](https://dineloop.craftlayer.store/demo).

- **You see "Pick a table."** The new version is live. Use this script.
- **You see an older page.** Your browser kept an old copy. Reload with Ctrl+Shift+R, or Cmd+Shift+R on a Mac. If that does not help, use the test site under "Plan B" below. Do not use this script on the old site, because its screens are different.

Whichever site you choose, do one full run of this script on it tonight, with the same phone and laptop. A rehearsal uses up the coupon and fills the stamp card, so reset the demo again before the real pitch.

## 30 minutes before

Do these in order.

1. On the laptop open `/login` and tap **Owner** (Ananya Rao). No phone number and no code is asked.
2. On **Today**, scroll to the end, press **Reset demo** and confirm. This clears what other visitors typed, brings today's figures back and signs you out. Table links stay the same. Do this once, before the pitch. Never press it during the pitch, because it ends every open visit. (The demo also starts over by itself when nobody has used it for three hours and someone opens it.)
3. On the laptop open three tabs:
   - Tab 1: `/login?as=waiter&next=/staff` (the waiter's floor)
   - Tab 2: `/` (the landing page)
   - Tab 3: `/pricing`
4. On the phone open `/demo` and leave it there.
5. Turn off notifications on both. Charge both. Use mobile data on the phone if the room's Wi-Fi is weak.
6. Take a screenshot of each main screen: menu, floor, kitchen, bill, paid page, owner's Today. If the network dies, you show those.

One browser holds one staff sign-in. Opening the kitchen changes tab 1 from waiter to kitchen. That is why the script signs in again with a link each time. The links to keep in a note:

| Screen | Address after `dineloop.craftlayer.store` |
| --- | --- |
| Waiter's floor | `/login?as=waiter&next=/staff` |
| Kitchen | `/login?as=kitchen&next=/kitchen` |
| Owner | `/login?as=owner&next=/owner` |
| Campus queue | `/login?as=waiter&next=/cafeteria/queue` |

## Four things you must not say

1. Do not say the demo takes real money. Payments in the demo are simulated.
2. Do not say WhatsApp messages are sent. No WhatsApp account is connected yet.
3. Do not say anyone is using it yet, unless that has become true.
4. Do not promise a date for anything on the "not built yet" list.

---

## The script

### 0:00 The problem (1 minute)

Nothing on screen yet. Look at the people.

**Say:** "Think of a restaurant on Saturday night. Every table is full. Two waiters. One table wants the menu, one wants to order, one wants the bill, and the owner is running between them."

**Say:** "And when those guests leave, the owner does not know who they were. If they came from a delivery app, the app knows. The restaurant does not."

**Say:** "DineLoop fixes both. Guests order and ask for the bill from their own phone. And if they agree, the owner can invite them back."

### 1:00 The landing page (30 seconds)

Laptop, tab 2. The headline is **One slip runs the whole table.**

**Say:** "This is DineLoop. One order slip. The guest writes it, the waiter confirms it, the kitchen cooks from it, and it becomes the bill."

**Say:** "What you will see is a demo restaurant called Juniper Kitchen. It is made up, and its payments and messages are simulated. The ordering, the kitchen and the bill are the real product."

*If it fails:* skip the page. Say the two lines and pick up the phone.

### 1:30 The guest orders (2 minutes)

Phone, `/demo`. The page says **Pick a table.**

1. Tap **T1**. The menu opens.
2. Point at the strip of dish photos. Butter Chicken is the first one. Tap **Choose**.
3. Pick **Full**. Pick **Less spicy**. Tap **Add, ₹420**.
4. Scroll to Butter Naan. Tap **Add** twice.
5. Tap **View order**, then **Place order**.

**Say, while tapping:** "At a real table the guest scans a code. No app. No account. No phone number. The green and red marks show veg and non-veg. Allergens are listed. The price is in rupees."

**Say, after Place order:** "Order sent. The phone says a waiter will confirm it. That is on purpose. Nobody cooks a mistake because a child was playing with the phone."

*If it fails:* go back to `/demo` and tap T3 or T6 instead. If the menu will not load at all, show the menu screenshot.

### 3:30 The waiter confirms (1 minute)

Laptop, tab 1, the floor.

1. Find **Open orders**. The T1 slip is there with the two dishes. New orders arrive within a few seconds.
2. Tap **Send to kitchen**.
3. Point at **Waiting for you**. Table T5 is calling a waiter. Tap **Done**.

**Say:** "Same slip, on the waiter's phone. One tap and it goes to the kitchen. And here is table five, calling. Nobody has to wave."

*If it fails:* open the waiter's link from your note again. If T1 is not there after ten seconds, refresh the page once.

### 4:30 The kitchen cooks (1 minute 30 seconds)

Laptop. Open the kitchen link from your note.

1. Point at the dark screen. The dishes are split by station: butter chicken on **Curry & rice**, naan on **Tandoor**.
2. Point at the note "Less spicy" and at the timer.
3. Point at T2. If it is past its time it shows a red **Late by … min** bar.
4. On a T1 ticket tap **Start cooking**, then **Bump: ready**. Show the phone: the order now says **Ready**.

**Say:** "The kitchen sees each dish on its own station, late ones first. The cook taps once to start and once when it is ready. Look at the guest's phone. It already knows."

*If it fails:* if the screen says **All clear**, the order was not sent from the floor. Open the waiter's link, tap **Send to kitchen**, and come back.

### 6:00 The guest pays (2 minutes)

First, laptop: open the waiter's link and tap **Mark served** on T1.

Phone:

1. Tap the **Bill** tab.
2. Under **Tip and split** choose **10%** and **2 people**. Tap **Get the bill**.
3. In **Coupon code** type `JK-WKDAP2` and tap **Apply**. The bill drops by 10% before tax.
4. Read the slip aloud.

| Line | Amount |
| --- | --- |
| Butter Chicken, full, and 2 Butter Naan | ₹540 |
| Coupon, 10% off | −₹54 |
| GST 5% | ₹24.30 |
| Tip 10% | ₹48.60 |
| Total | ₹558.90 |
| Each of two people | ₹279.45 |

5. Scroll to **Collect a stamp for this visit**. Type `99990 00004`. This is a made-up guest with four visits. Leave both boxes empty and tap **Save my number**.
6. Go back up. Tap **Mark paid (simulated), ₹279.45**. Tap it again for the second share.

**Say, at the bill:** "GST, the tip and the split are worked out by the server, to the last paisa. Two friends, two halves, no calculator."

**Say, at the number:** "Leaving a number is optional. Two boxes, both empty. One for the bill, one for offers. If the guest does not tick offers, the owner cannot send offers."

**Say, at the payment:** "In this demo I press a button and it says simulated. At a real restaurant the money goes from the guest straight to the restaurant's own UPI ID, and the guest taps 'I have paid'. The bill does not close until the staff confirm the money arrived. We never touch the money."

Do not tap **Open UPI app**. The demo UPI ID is not real.

*If it fails:*
- **Get the bill** is grey: the order is not confirmed yet. Tap **Send to kitchen** on the floor.
- The coupon is refused: someone used it. Say "coupons work once" and go on without it. The total is then ₹621, or ₹310.50 each.
- Nothing works on the phone: on the floor, under **Tables**, tap **Make bill**, then **Cash** under **Bills to collect**. Say "or the guest just pays cash, like today."

### 8:00 The guest comes back (1 minute)

Phone. The page now says **Paid. This payment was simulated.**

1. Point at **Your stamp card is full**. It was the fifth visit, so there is a ₹150 coupon for next time.
2. Tap **Spin**. Show the prize and its code.
3. Tap 5 stars, then **Send review**. Point at **Post a review on Google**. Do not tap it, because the demo link goes to an example page.

**Say:** "This is the part a paper menu cannot do. The fifth visit earns ₹150 off. The wheel gives a coupon for the next visit, never for this one. And every guest gets the same Google review link, happy or not. A low rating also shows up on the owner's screen, so they can put it right."

*If it fails:* if the stamp card is not full, say "a stamp for each paid visit, ₹150 off on the fifth" and go to the wheel.

### 9:00 The owner's morning (2 minutes)

Laptop. Open the owner's link.

1. **Today**: the dish that sells most, the open orders on their dials, money collected with the last seven days, and the tables in use.
2. **Guests coming back**: how many returned, how many said yes to offers.
3. In the side menu open **Campaigns**. Show **New campaign**, the audience and the preview. Then scroll to **Outbox**.
4. If there is time, open **Menu** and switch one dish to **Sold out**.

**Say:** "This is what the owner sees with the morning tea. These figures are sample figures. The interesting one is here: guests coming back."

**Say, on Campaigns:** "The owner picks who to invite, and sees how many of them agreed. Only those are included. In this demo the messages stop in this list. Real WhatsApp sending is the next connection we have to make, and I will not pretend it is done."

*If it fails:* stay on Today and tell the campaign part without the screen.

### 11:00 Price and ask (1 minute)

Laptop, tab 3, the price page.

| Plan | Monthly | Yearly | What it adds |
| --- | --- | --- | --- |
| Starter | ₹999 | ₹9,999 | QR ordering, floor, kitchen, GST bill, customer list, reports. One outlet. |
| Growth | ₹2,499 | ₹24,999 | Stamps, the wheel and campaigns. One outlet. |
| Pro | ₹4,999 per outlet | ₹49,999 per outlet | Several outlets under one business. |

Prices are before 18% GST.

**Say:** "₹999, ₹2,499 or ₹4,999 a month. No commission on any order. Fourteen days free, no card. When the trial ends, the guests can still order. Only the extras stop."

**Say, to a restaurant owner:** "Give me your menu and your number of tables. I would like to set it up with you and stand there for one Friday evening."

**Say, to an investor or a panel:** "The product runs from scan to paid bill today. What I need next is the first pilot restaurants, a WhatsApp Business account and a payment partner."

Then stop talking.

### If you are asked about canteens (1 minute, optional)

1. Phone: open `/cafeteria` and choose **South Indian counter**, then **Order here**.
2. Add one Idli sambar. Type campus ID `STU014`. The page shows that the institution pays half, and what is left of today's benefit.
3. Tap **Place order**. Show the **Pickup token**.
4. Laptop: open the campus queue link from your note, not the button on the page.

**Say:** "The same product runs a campus counter. The institution's meal rule decides who pays what. This part is a working demo. A real campus would need sign-in for its members first, and we would build that with the first one."

*If it fails:* use `EMP001`. That meal is fully covered, so there is nothing to collect.

---

## Questions you will get

Short answers that are true today.

**Does the guest need an app?**
No. The code opens a web page.

**What if a guest does not want to scan?**
They tell the waiter. The waiter scans the table's code on their own phone and places the order for them. Staff can also make the bill with **Make bill**, so the guest never needs a phone.

**Do you take the payment?**
No. The guest pays the restaurant's own UPI ID, or cash, or card at the counter. Staff confirm that the money arrived. There is no online card payment and no automatic check with the bank yet. For that we need a payment partner such as Razorpay or Cashfree.

**What if a guest says they paid and did not?**
The bill stays open. Staff see "Guest says paid", check their UPI app, and tap **Confirm** or **Not received**. Who confirmed it is saved.

**Does WhatsApp work?**
Not yet. The offers, the audience and the consent are built. The sending is not connected. It needs a WhatsApp Business account and Meta's approval. Until then a real restaurant cannot send a campaign.

**Does it replace Petpooja or my POS?**
No. It works beside it. There is no link between the two today, so a bill that must be in the POS has to be entered there. That link is on our list, not on our screens.

**Can it print a kitchen ticket?**
Not yet. The kitchen uses a screen. Any tablet or TV with a browser works.

**Is the bill a legal GST invoice?**
It shows the GST amount. An accountant has not reviewed the invoice format yet. Keep issuing your current invoice until that is done.

**Who owns the customer data?**
The restaurant. Another restaurant cannot see it. Every request is limited to one business in the database itself, not only in the screens. We have automated tests that try to cross over.

**Where is the data?**
In a Postgres database in Singapore. The site runs on Cloudflare.

**What about the data protection law?**
Leaving a number is optional, consent for bills and for offers is separate, and opting out is one tap. A lawyer has not reviewed it yet, so I will not claim full compliance.

**What happens if the internet goes down?**
The screens stop updating and say so. Orders already placed are safe. The kitchen goes back to paper until it returns. There is no offline mode.

**Is there Hindi?**
Not yet. The screens are in English.

**What does it really cost, with everything?**
The plan plus 18% GST. Growth is ₹2,948.82 a month with GST. There is no commission and no fee for more tables or staff.

**Can I cancel?**
Yes. A cancelled plan runs until the end of the paid period. After that ordering still works and nothing is deleted. Only stamps, the wheel, campaigns and extra outlets stop.

**How many customers do you have?**
Say the true number. If it is zero, say: "None yet. I am here for the first ones."

**How will you make the money back per restaurant?**
Our cost and sales figures are estimates in [05-pricing-and-revenue.md](05-pricing-and-revenue.md). Call them estimates. We have no measured numbers yet.

**What is not built yet?**
Online payment, WhatsApp sending, POS links, printing, inventory, dish photos uploaded by the owner, add-ons such as "extra cheese", refunds and Hindi. The full list is in [IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md).

---

## Plan B: the new version is not live, or there is no internet

**The live site is old:** use the test site. It runs the new version, with its own demo restaurant:

[dineloop-staging.campusloop.workers.dev/demo](https://dineloop-staging.campusloop.workers.dev/demo)

Everything in this script works the same there. Put this address in front of every link in your note, and press **Reset demo** there too. If someone asks about the address, say: "This is our test site. The release is the next step."

**Neither site answers:** run the demo on the laptop. Start it at least 20 minutes before, because the first load of each page is slow.

```bash
DATABASE_URL= pnpm dev
```

If `pnpm` does not start on your machine, use `DATABASE_URL= node_modules/.bin/next dev --webpack --port 3101`.

Keep the empty `DATABASE_URL=` in front. It makes the app use a local file with demo data. Without it, the app may connect to the real database. Then open `http://localhost:3101/demo` in one window and the staff screens in a second, private window. Make the first window narrow, so it looks like a phone. Open every page once before you start.

**No internet at all:** the same command works once the packages are installed. Test it with the Wi-Fi switched off tonight, not tomorrow.

**Nothing works:** show the screenshots and tell the story in the same order. The story is: scan, confirm, cook, pay, come back.

## If something breaks

| What you see | What to do |
| --- | --- |
| "The demo is not answering." | Wait ten seconds, tap **Try again** once, then open the test site from Plan B. |
| "This table could not be opened" | Open `/demo` again and pick a table. |
| "This visit has ended" | Tap **Start a new visit**. |
| "Too many requests" | Wait for the seconds it shows. Keep talking. |
| The staff screen belongs to the wrong role | Open the right link from your note. |
| The owner's figures are zero | The demo was not reset today. Say "a new day starts at zero" and open **Reports**, which shows the week. |
| A strange order or name appears | The demo is shared, so other visitors use it too. Say so and go on. |

## What to leave behind

- The demo: [dineloop.craftlayer.store/demo](https://dineloop.craftlayer.store/demo)
- The prices: [dineloop.craftlayer.store/pricing](https://dineloop.craftlayer.store/pricing)
- Email: dineloop@craftlayer.store. Send a test message tonight and check that it arrives.
