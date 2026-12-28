# API reference

Every route under `src/app/api`. The app's own screens use them. There is no public API for other systems: no API keys, no version number and no promise that a route stays the same.

## Rules for every route

**Requests.** Bodies are JSON objects of at most 16,000 characters (60,000 for the menu import). Field names are exact. Money is whole paise.

**Answers.** JSON with `Cache-Control: no-store`. Success is always 200. An error is `{ "error": "text to show the user" }`.

**Writes from another website** are refused with 403 for every `/api/*` route. The check reads the `Sec-Fetch-Site` and `Origin` headers.

**Tenant.** The server finds the outlet, business or campus from the sign-in or the code in the address. No route takes it from the body, except where an outlet of the same business is named.

| Status | Meaning |
| --- | --- |
| 400 | A field is missing or wrong |
| 401 | Not signed in: "Please sign in again." |
| 402 | The plan does not include this |
| 403 | The role may not do this, the outlet is a draft, the shared demo is locked, or the request came from another website |
| 404 | It does not exist, or it belongs to someone else |
| 409 | It clashes with the present state, for example a bill that has changed |
| 429 | Too many requests. The text says how long to wait. |
| 500 | A fault in the app: "Something went wrong" |
| 502 | The email code could not be sent |
| 503 | WhatsApp is not connected, or the health check failed |

400, 401, 403, 404, 429 and 500 can come from most routes and are not repeated below. The tables name the errors that are special to a route.

**Limits** are counted for each address and code, in a fixed window, unless the table says otherwise.

## Health and account

| Route | Needs | Body | Answer | Special errors |
| --- | --- | --- | --- | --- |
| `GET /api/health` | Nothing | | `{ ok, migrations }` | 503 when the database does not answer or lacks a migration |
| `GET /api/account` | Email account | | `{ id, name, email }` | 401 `{ error: "Unauthorized" }` |

## Sign-in

| Route | Needs | Body | Answer | Special errors |
| --- | --- | --- | --- | --- |
| `POST /api/auth/otp` | Nothing. 20 in 10 minutes. | `phone` | `{ sent, demoCode? }`. `demoCode` only for demo staff. | |
| `POST /api/auth/verify` | Nothing. 20 in 10 minutes. | `phone`, `code` | `{ name, role, home }` and the demo cookie | 401 wrong or old code |
| `GET /api/auth/me` | Nothing | | `{ name, role }`, both null when signed out | |
| `POST /api/auth/logout` | Nothing | `everywhere?` | `{ ok, home }` | |
| `GET`, `POST`, `PUT`, `PATCH`, `DELETE /api/auth/[...path]` | Decided by Neon Auth | Decided by Neon Auth | Passed on from Neon Auth | |

Team sign-in, sign-up and password reset are server actions in `src/app/auth`, not API routes.

## Business and workspace

These need an email account and no role.

| Route | Limit | Body | Answer | Special errors |
| --- | --- | --- | --- | --- |
| `POST /api/app/businesses` | 10 in 10 minutes for each account | `businessName`, `category`, `outletName`, `city` | `{ home }` | 409 when the account owns 5 businesses |
| `POST /api/app/workspace` | | `outletId` | `{ home }` and the workspace cookie | 404 no access to that outlet |
| `POST /api/app/invitations/[token]` | 10 in 10 minutes for each account | `code?` | `{ home }`, or `{ needsCode: true }` after a code was sent | 400 wrong code, 403 other email, 404 expired or cancelled, 409 already on the team, 502 code not sent |

`category` is one of `restaurant`, `cafe`, `qsr`, `bar`, `cloud_kitchen`, `food_court`, `hotel`.

## Guest at a table

The code in the address picks the table. Nobody signs in. `sessionId` comes from `join` and names the visit. Every route gives 404 for an unknown code and 403 when the outlet is a draft or suspended.

| Route | Limit a minute | Body | Answer | Special errors |
| --- | --- | --- | --- | --- |
| `GET /api/t/[token]?session=` | | | The whole guest screen: menu, orders, bill, rewards | 404 the visit has ended |
| `POST /api/t/[token]/join` | 30 | | `{ sessionId }` | |
| `POST /api/t/[token]/orders` | 10 | `sessionId`, `cart` | The order | 409 the visit is closed or the bill is being paid |
| `POST /api/t/[token]/requests` | 10 | `sessionId`, `kind`: `waiter` or `bill` | The call | |
| `POST /api/t/[token]/bill` | 20 | `sessionId`, `tipPercent`, `splitCount` | The bill | 409 an order is not confirmed yet, or payment has started |
| `POST /api/t/[token]/bill/pay` | 20 | `sessionId`, `partIndex`, `amount`, `method`, `receiptEmail?` | The bill | 409 no bill yet, share already paid or claimed, or the amount has changed |
| `POST /api/t/[token]/coupon` | 10 | `sessionId`, `code` | `{ code, label }` | 404 unknown code, 409 already used or a coupon is applied |
| `POST /api/t/[token]/customer` | 5 | `sessionId`, `phone`, `name?`, `consentService`, `consentMarketing` | `{ ok }` | 404 the visit has ended |
| `POST /api/t/[token]/review` | 5 | `sessionId`, `rating` 1 to 5, `comment?` | The review | 409 before payment, or a second review |
| `POST /api/t/[token]/spin` | 5 | `sessionId` | The prize and its code | 409 before payment or a second spin, 403 the plan has no rewards |

- `cart` is a list of up to 50 lines: `{ itemId, variantId, qty, note? }`. Quantity is 1 to 20 and a note is up to 140 characters. The server uses its own prices.
- `tipPercent` is 0 to 50. `splitCount` is 1 to 20.
- `method` is `upi`, `card`, `cash` or `bank_transfer`. **At a real outlet `bill/pay` only records a claim** (`pending`). Staff confirm it. In the demo it simulates a payment. `receiptEmail` is stored, and no receipt is sent.

`POST /api/u/[token]` stops marketing messages for the person behind the link. It has no body, answers `{ restaurantName }`, and is limited to 5 a minute for each address.

## Guest at a campus counter

| Route | Limit a minute | Body | Answer | Special errors |
| --- | --- | --- | --- | --- |
| `GET /api/cafeteria` | | | The demo campus: its counters and demo member codes | |
| `GET /api/c/[token]` | | | The counter and its menu | 409 the counter is paused |
| `POST /api/c/[token]/quote` | 20 | `employeeCode`, `cart` | Gross, subsidy and the part to pay | 404 unknown member, 409 paused |
| `POST /api/c/[token]/orders` | 10 | `employeeCode`, `cart` | The order with its pickup token | 404 unknown member, 409 paused |
| `GET /api/c/[token]/orders/[orderId]` | | | The order. It works while the counter is paused. | |

`cart` is a list of `{ itemId, qty }`. The employee code is the only proof of who is ordering. See [PRIVACY-SECURITY.md](PRIVACY-SECURITY.md).

## Floor and kitchen

| Route | Permission | Body | Answer | Special errors |
| --- | --- | --- | --- | --- |
| `GET /api/staff` | `floor:view` or `kitchen:view` | | Tables, open orders, calls and bills | |
| `POST /api/orders/[orderId]/status` | `floor:view` or `kitchen:view`, and a role that may set this status | `to`: `confirmed`, `cooking`, `ready`, `served` or `cancelled` | The order | 409 the move is not possible |
| `POST /api/orders/[orderId]/items/[itemId]/status` | `kitchen:view` | `to`: `cooking` or `ready`; `station?` | The order | 409 not sent to the kitchen yet, 403 another station's dish |
| `POST /api/requests/[requestId]/resolve` | `requests:resolve` | | The call | |
| `POST /api/staff/tables/[tableId]/bill` | `payments:collect` | `sessionId` | The bill | 409 an order is not confirmed yet |
| `POST /api/staff/tables/[tableId]/payments` | `payments:collect` | `action`: `confirm` or `reject`; `sessionId`, `partIndex`. For `confirm` also `method` and `amount`. | The bill | 409 the bill has changed, or there is no claim to refuse |
| `POST /api/staff/tables/[tableId]/cash` | `payments:collect` | `sessionId`, `partIndex` | The bill | 409 already paid. No screen uses this route. It writes no activity log row. |
| `POST /api/staff/tables/[tableId]/close` | `payments:collect` | `sessionId` | `{ label, unpaid }` | 409 open orders, or a claim is waiting |

`close` frees the table and never records a payment.

## Owner: dashboard and reports

| Route | Permission | Body or query | Answer |
| --- | --- | --- | --- |
| `GET /api/owner` | `owner:view` | | Today's figures, open alerts, growth figures and 7 days of takings |
| `GET /api/owner/reports?days=` | `owner:view` | `days`: 7, 30 or 90 | A CSV file, `dineloop-sales.csv`. It holds no guest names or numbers. |
| `POST /api/owner/alerts/[alertId]/resolve` | `feedback:resolve` | | `{ ok }` |

## Owner: menu

All need `menu:edit`.

| Route | Body | Answer | Special errors |
| --- | --- | --- | --- |
| `GET /api/owner/menu` | | The menu with categories and dishes | |
| `POST /api/owner/menu/categories` | `name` (2 to 40 characters) | `{ id }` | |
| `PATCH /api/owner/menu/categories/[categoryId]` | `name?`, `sortOrder?` | `{ ok }` | |
| `DELETE /api/owner/menu/categories/[categoryId]` | | `{ ok }` | 409 it still has dishes |
| `POST /api/owner/menu/items` | A dish | The dish | |
| `PUT /api/owner/menu/items/[itemId]` | A dish | The dish | |
| `PATCH /api/owner/menu/items/[itemId]` | `available` | `{ ok }` | |
| `DELETE /api/owner/menu/items/[itemId]` | | `{ ok }` | |
| `POST /api/owner/menu/import` | `text`: a pasted price list | `{ dishes, categories }`. All lines are saved or none. | 400 with the line that is wrong, 409 a dish is already on the menu |

A dish is `categoryId`, `name`, `description?`, `veg`, `spice`, `station`, `prepMinutes`, `allergens` (a list), `variants` (1 to 6 of `{ id?, name, price }`), `available`, `dealLabel?` and `dealPercentOff?`. A price is 1 paisa to ₹1,00,000.

## Owner: tables

Both writes on an existing table are refused in the demo. All need `tables:manage`.

| Route | Body | Answer | Special errors |
| --- | --- | --- | --- |
| `POST /api/owner/tables` | `label` (1 to 12 characters), `seats` (1 to 30) | The table with its code | 409 the label exists |
| `DELETE /api/owner/tables/[tableId]` | | `{ label }` | 409 guests are sitting there |
| `POST /api/owner/tables/[tableId]/rotate` | | `{ ok }`. The old printed code stops working. | |

## Owner: customers and campaigns

| Route | Permission | Body | Answer | Special errors |
| --- | --- | --- | --- | --- |
| `GET /api/owner/customers` | `customers:view` | | Customers with visits, consent and stamps. Phone numbers are masked in the demo. | |
| `POST /api/owner/customers/[customerId]/withdraw` | `customers:view` | `purpose`: `service` or `marketing` | `{ ok }` | |
| `GET /api/owner/loyalty` | `customers:view` | | Stamp cards, rewards and coupons | |
| `GET /api/owner/campaigns` | `campaigns:send` | | Past campaigns, the simulated messages and how many people can be reached | |
| `POST /api/owner/campaigns` | `campaigns:send` | `template`, `audience`, `offerKind`, `offerValue`, `detail?` | The result with counts | 402 not in the plan, 503 a real outlet: WhatsApp is not connected and nothing is sent |

- `template`: `winback`, `weekday`, `new_dish` or `event`.
- `audience`: `all`, `new`, `regular` or `lapsed`. Only people who agreed to marketing are included.
- `offerKind` `percent` takes 5 to 50. `flat` takes 2,000 to 1,00,000 paise.

## Owner: outlet, business and team

| Route | Permission | Body | Answer | Special errors |
| --- | --- | --- | --- | --- |
| `PATCH /api/owner/settings` | `settings:edit` | `googleReviewUrl?`, `taxPercent?`, `upiVpa?` | `{ ok }` | 403 in the demo for the link and the UPI ID |
| `PATCH /api/owner/outlet` | `settings:edit` | `name`, `city`, `phone?`, `address?`, `pinCode?`, `fssaiLicense?` | `{ ok }` | 403 in the demo |
| `POST /api/owner/outlet` | `outlet:manage` | `status`: `draft` or `published` | `{ ok }` | 409 "Finish these first: …", 403 in the demo |
| `POST /api/owner/outlets` | `outlet:manage` | `name`, `city` | `{ id }` | 402 the plan covers one outlet, 403 in the demo |
| `PATCH /api/owner/business` | `outlet:manage` | `name`, `legalName?`, `gstin?`, `phone?` | `{ ok }` | 403 in the demo |
| `POST /api/owner/team/invitations` | `staff:manage`. 20 an hour for each business. | `email`, `role`, `restaurantId?` | `{ id, link }`. The link is shown once. | 403 a role you may not give, 409 already on the team |
| `DELETE /api/owner/team/invitations/[invitationId]` | `staff:manage` | | `{ ok }` | |
| `PATCH /api/owner/team/members/[memberId]` | `staff:manage` | `role`, `restaurantId?` | `{ ok }` | 409 the last owner |
| `DELETE /api/owner/team/members/[memberId]` | `staff:manage` | | `{ ok }` | 409 the last owner |

The team routes are refused in the demo with 403. The plan has no route: it is changed by the operator. See [SUBSCRIPTION-BILLING.md](SUBSCRIPTION-BILLING.md).

## Campus

These work on the campus of the person's own business. A business without a campus gets 404. No route creates a campus.

| Route | Permission | Body | Answer | Special errors |
| --- | --- | --- | --- | --- |
| `GET /api/cafeteria/queue` | `campus:operate` | | The counters, paused ones too | |
| `GET /api/cafeteria/queue/[outletId]` | `campus:operate` | | The open orders of one counter | |
| `POST /api/cafeteria/orders/[orderId]/status` | `campus:operate`. With `confirmPayment` also `payments:collect`. | `to`: `accepted`, `preparing`, `ready`, `collected` or `cancelled`; `confirmPayment?` | The order | 409 the move is not possible, or the counter payment is not confirmed |
| `POST /api/cafeteria/orders/[orderId]/pay` | `payments:collect` | | The order | 409 the order is cancelled |
| `GET /api/institution` | `campus:manage` | | Today's campus report, members, groups and counters | |
| `POST /api/institution/members` | `campus:manage` | `employeeCode`, `displayName`, `groupId`, `active` | The report | |
| `PATCH /api/institution/groups/[groupId]` | `campus:manage` | `kind`: `full`, `part` or `none`; `percentCovered` 0 to 100; `dailyCapPaise`: null or up to 10,00,000 | The report | |
| `PATCH /api/institution/outlets/[outletId]` | `campus:manage` | `active` | The report | |

## Demo

| Route | Permission | Answer | Notes |
| --- | --- | --- | --- |
| `POST /api/demo/reset` | `demo:reset`, in the demo restaurant only | `{ ok }` | Deletes the demo's rows, fills them again and signs you out. 6 in 10 minutes for all visitors together. |

`GET /demo/[table]` is a page route, not an API route. It sends the visitor to the present code of a demo table.

## Not built

Webhooks (there is no payment gateway and no WhatsApp provider to send them), API keys, pagination, bulk export of customers, and an OpenAPI file.

## Related documents

[AUTHENTICATION-AUTHORIZATION.md](AUTHENTICATION-AUTHORIZATION.md), [PAYMENT-ARCHITECTURE.md](PAYMENT-ARCHITECTURE.md), [SYSTEM-ARCHITECTURE.md](SYSTEM-ARCHITECTURE.md)
