# User guide

Last checked against the code: 28 December 2026.

This guide explains each screen. For a first setup read [RESTAURANT-ONBOARDING.md](RESTAURANT-ONBOARDING.md). For daily work read [STAFF-HANDBOOK.md](STAFF-HANDBOOK.md).

## For guests

1. **Scan the code** on the table. The menu opens in the browser. No app and no account.
2. **Find a dish.** Use **Veg only** and **Allergens** to hide what you do not want. The allergen list comes from the restaurant. Tell your waiter about a serious allergy.
3. **Add it.** A dish with sizes opens a page for the size, the spice and a note for the kitchen.
4. **Place the order.** Tap **View order**, check it, then **Place order**. A waiter confirms it before the kitchen starts.
5. **Follow it** under **Orders**.
6. **Need something?** Tap **Call waiter** or **Ask for the bill**.
7. **Pay** under **Bill**. Choose a tip and how many people share, then tap **Get the bill**. You can enter a coupon code before you pay.
8. **By UPI:** pay in your UPI app, then come back and tap **I have paid**. Staff check that the money arrived. **By cash or card:** pay your waiter or the counter.

Everyone at the table can scan the same code. You all see the same orders and the same bill.

### Your phone number

It is optional. If you save it, you collect a stamp for each paid visit, and five stamps give ₹150 off a later bill. Two boxes ask whether the restaurant may send you your bill and updates, and whether it may send you offers. Both are empty until you tick them. You can stop offers with the link in a message, or by telling the staff.

No WhatsApp messages are sent yet.

### After you paid

You can spin the wheel once for a coupon for your next visit, rate the visit and post a review on Google. Take a screenshot of a coupon if you did not save your number.

## For owners and managers

The menu on the left shows only the pages your role can open.

### Service

- **Floor:** calls, bills to collect, open orders and all tables.
- **Kitchen:** tickets by station.

### Restaurant

- **Today:** money collected since midnight, orders, tips, the last seven days, tables in use, top dishes, how many guests came back, low ratings and latest reviews.
- **Reports:** 7, 30 or 90 days. **Download CSV** gives a file for a spreadsheet. What each number means is written on the page.
- **Menu:** categories and dishes, sizes and prices, allergens, deals, and the switch between **On the menu** and **Sold out**. A new price does not change orders that were already placed.
- **Tables and codes:** add tables, print codes, replace a code, remove a table.

### Guests

- **Customers:** guests who left a number, with visits, spend and what they agreed to. **Record STOP** ends offers for one guest.
- **Campaigns:** choose a template, an audience and an offer. Only guests who agreed are counted. Real restaurants cannot send yet, because WhatsApp is not connected.
- **Loyalty and games:** stamps, coupons, and the chance of each prize on the wheel. The rules cannot be changed yet.

### Business

- **Setup:** what is left before you can publish.
- **Settings:** outlet details, GST percent, UPI ID, Google review link, legal name and GSTIN.
- **Team:** invite people, change what they can do, remove them.
- **Outlets:** switch outlet, or add one on the Pro plan.
- **Plan:** days left in the trial, and how to start a plan.
- **Activity:** the last 100 important actions and who did them. Nobody can edit this list.

## Roles

| Role | Can do |
| --- | --- |
| Owner | Everything, including the plan and other owners |
| Organization admin | Everything except the plan and owners |
| Manager | Service, menu, tables, customers and campaigns |
| Branch manager | Service, menu and tables |
| Cashier | Floor and collecting payments |
| Waiter | Floor, orders and collecting payments |
| Kitchen | Kitchen screen |
| Marketing | Customers, loyalty and campaigns |
| Accountant | Today and Reports, read only |

A person can be limited to one outlet. Then they never see the team, the outlets, the plan or the activity of the whole business.

## The demo

Open `/demo`. Pick a table as a guest, or sign in as staff with one tap.

- Orders, the kitchen and the bill are the real product.
- Payments and WhatsApp messages are simulated.
- The restaurant, its people and its figures are made up.
- Everyone shares the demo. Do not enter a real phone number.
- Table codes cannot be replaced or removed there. The UPI ID, the review link and the business details are locked. Setup is hidden, and Team, Outlets and Plan are read only.

The campus demo is at `/cafeteria`. Use campus ID `EMP001`, `STU014` or `VIS001`.

## Your account

`/account` shows your sign-in. The menu with your name has **Switch outlet**, **Your account**, **Sign out** and **Sign out on every device**. If you forgot your password, use **Forgot password** on the sign-in page.

You cannot delete your account or your business yourself yet. Write to dineloop@craftlayer.store.
