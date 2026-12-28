# Product roadmap

Last checked against the code: 28 December 2026.

This is an order of work, not a promise. It has no dates on purpose. The state of each item is in [IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md).

## Now: release what is built

The new version is finished in the code and not live yet. Nothing below matters until this is done.

1. Staging runs the new version. Run a full visit there with two separate businesses, and look at every screen on a phone.
2. Back up the production database, run the two new migrations, then deploy. Steps: [DEPLOYMENT.md](DEPLOYMENT.md) and [BACKUP-RESTORE.md](BACKUP-RESTORE.md).
3. Check the live site with the smoke test and one visit by hand.

## Next: the first real restaurants

What a pilot needs before it can be relied on during a busy evening.

| Item | Why | Needs from outside |
| --- | --- | --- |
| Accountant's review of the bill | A restaurant must know if this bill can be its GST invoice | A chartered accountant |
| Lawyer's review of the privacy text and terms | We store phone numbers | A lawyer |
| Load test | We do not know the limits yet | Nothing |
| Sound for new orders in the kitchen | A silent screen is easy to miss | Nothing |
| Printed kitchen ticket | Many kitchens still use paper | A printer to test with |
| Add-ons on a dish ("extra cheese") | Most menus have them | Nothing |
| Change or cancel a dish after the order | Happens every evening | Nothing |
| Own dish photos | The demo has photos, a real menu has none | File storage |
| Export and delete one guest's data | A guest may ask for it | The lawyer's answer on time limits |

## Then: money and messages

These wait for accounts that only the business can open.

| Item | Blocked by |
| --- | --- |
| Online payment with provider confirmation and refunds | A Razorpay or Cashfree account |
| WhatsApp messages to real guests | A WhatsApp Business account and approved templates |
| Subscription checkout, renewals and invoices | The payment account, and an accountant's review of our own invoices |
| Proof that a phone number belongs to the guest | An SMS or WhatsApp code service |
| Platform admin screen | Nothing outside. It is needed once plans are sold in numbers. |

## Later: only if pilots ask for it

- Link to Petpooja or another POS. It needs their partner programme.
- Inventory and recipe costs.
- Shared menu and combined reports for several outlets.
- Hindi, then other languages.
- Sections, moving and joining tables, reservations, shifts.
- Loyalty rules that an owner can change.

## Campus

The demo works. Before a real campus: sign-in for members, a way to set up a campus, reports per vendor, and a legal and accounting check of who pays whom. No wallet and no settlement before that check. Background: [09-cafeteria-integration.md](09-cafeteria-integration.md).

## How we choose

An item moves up when a pilot restaurant cannot run an evening without it. It does not move up because a competitor has it.
