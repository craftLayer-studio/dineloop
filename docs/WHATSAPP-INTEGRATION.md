# WhatsApp integration

**Status: Blocked by external credentials.** DineLoop sends no WhatsApp message to anyone. The demo writes messages to a table so that you can see what they would say.

## What happens today

| | Demo restaurant | Real outlet |
|---|---|---|
| Collecting a number with consent | Works | Works |
| Message after a paid visit | Written to `outbox` with status `simulated_sent` | Not written, not sent |
| Campaign | One row per person in `outbox`, status `simulated_sent`, each with a personal coupon | Refused with 503: "WhatsApp is not connected yet, so nothing was sent. Your customer list and consent records are saved." |
| Opt-out link `/u/{token}` | Works | Works |

A real outlet is refused, not simulated, because an owner who sees "sent" would believe that guests got the message. No message may ever be shown as delivered before a provider says so.

The only adapter is `simulatedWhatsApp` in `src/server/messaging.ts`. It makes no network call and needs no key.

## Consent

- Ordering works without giving a number.
- There are two separate choices, never ticked in advance: bill messages (`service`) and offers (`marketing`).
- Every decision is a new row in `consent_records`, with the time, the way it was given and the version of the notice (`2026-11-v1`). The latest row counts. The application cannot change or delete old rows.
- A campaign goes only to customers whose latest `marketing` decision is yes. The others are counted as skipped.
- Each campaign message ends with "Reply STOP or tap {link} to stop offers." The link works without signing in, and tapping it twice does no harm.
- Staff can record a withdrawal on the customers screen.
- Nobody proves that a number is theirs, because no code is sent. So a number that was saved before cannot be renamed or withdrawn by the first person who types it at a table.

"Reply STOP" does not work yet, because nothing receives replies. Staff have to record it by hand.

## Templates

Four campaign templates are in `src/domain/growth.ts`: win-back, weekday offer, new dish and event. They are drafts and have not been sent to Meta. The bill message is written in `onVisitPaid` in `src/server/store/growth.ts`.

## What Meta needs first

Rules and prices change, so check the [WhatsApp Business Platform documentation](https://developers.facebook.com/docs/whatsapp) before you start. In general:

1. A Meta business account with a verified business.
2. A WhatsApp Business Account and a phone number that is not used in the WhatsApp app.
3. A decision: one sender for DineLoop, or one per restaurant. Guests expect the restaurant's name.
4. Approved templates in the right category. Bill messages are "utility". Offers are "marketing" and cost more.
5. A payment method for message fees, and a rule for who pays them.
6. A permanent access token, the phone number id, and a secret for checking webhooks. Staging needs its own test number.
7. A legal review of the consent text and of who is responsible for the data.

## What the code needs

1. An adapter with the same `MessagingAdapter` interface that calls the Cloud API or a provider.
2. Sending outside the database transaction. Today the simulated send is one insert inside it. A slow network call there would hold locks.
3. A queue with retries, so a campaign to many people does not run inside one request.
4. A webhook that checks the signature, stores each event once, and sets sent, delivered, read or failed from what Meta reports.
5. Incoming "STOP" recorded as a withdrawal with channel `whatsapp`.
6. A limit on how often one person gets an offer, and quiet hours.
7. Tests for a wrong signature, a repeated event, a failed send and a person who withdrew between selection and sending.
8. The check in `sendCampaign` changed from "is demo" to "has a connected sender".

The prices and rules for owners are in [PRICING-AND-REVENUE.md](PRICING-AND-REVENUE.md). How personal data is handled is in [PRIVACY-SECURITY.md](PRIVACY-SECURITY.md).
