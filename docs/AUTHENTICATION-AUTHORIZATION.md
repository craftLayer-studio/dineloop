# Authentication and authorization

This page says how people prove who they are, and what each role may do. The code is in `src/server/session.ts`, `src/server/store/auth.ts`, `src/server/store/organizations.ts` and `src/domain/roles.ts`.

## Who signs in, and how

| Person | How they get in | What it proves |
| --- | --- | --- |
| Guest at a table or counter | The code printed on the table or counter | Only that they have the code. There is no guest account. |
| Restaurant team | Email and password, through Neon Auth | That they own the account |
| Demo visitor | One tap on a role. Behind it a phone number and a code shown on the screen. | Nothing. The demo is open to everybody. |

Not built: a sign-in code by SMS or WhatsApp, two-step sign-in, sign-in with Google, and single sign-on.

## Team sign-in

1. A person signs up or signs in at `/auth/sign-up` or `/auth/sign-in`. The password needs at least 8 characters. The server passes it to Neon Auth and does not store it.
2. The account alone opens nothing. The person creates a business or accepts an invitation. Both add a row to `organization_members`.
3. The person picks an outlet at `/app`. The choice is kept in the `dl_workspace` cookie.
4. On every request the server reads the account and then checks the membership for that outlet in the database. The role comes from the membership, not from the cookie.

If someone is removed from the team, their next request is refused.

A forgotten password is reset with a link sent by email.

### Cookies

| Cookie | Holds | Life | Protection |
| --- | --- | --- | --- |
| Neon Auth cookies | The email session | Set by Neon Auth | Signed with `NEON_AUTH_COOKIE_SECRET` |
| `dl_workspace` | The id of the chosen outlet | 30 days | It is only a choice, and is checked on every request |
| `tt_staff` | Demo staff id, session number and expiry | 12 hours | Signed with `SESSION_SECRET` |

The two DineLoop cookies are `HttpOnly` and `SameSite=Lax`, and `Secure` in production. Signing in by email removes the demo cookie, so the two ways never mix.

In production the app stops with an error if `SESSION_SECRET` has fewer than 16 characters or `NEON_AUTH_COOKIE_SECRET` has fewer than 32.

### Signing out

"Sign out" ends the email session on this device and clears both DineLoop cookies. "Sign out everywhere" also ends the other sessions of the account. The Neon Auth library keeps a signed copy of the session in a cookie for up to 5 minutes, so another device may stay signed in for that long. This delay was read in the library's code and has not been measured.

## Creating a business

Any account can create a business at `/app/new`. The person becomes its owner. The business starts with one draft outlet, a 14-day trial of the Growth plan and 5% GST. One account can own up to 5 businesses.

Creating a business does not ask for a proven email address. Accepting an invitation does.

## Invitations

- An owner or admin gives an email address, a role and, if wanted, one outlet.
- The app shows a link once. **No email is sent.** The inviter shares the link.
- The link works for 7 days and one time. Only a hash of it is stored.
- The person must sign in with the invited address. If the address is not proven yet, a code is sent to it first.
- Inviting the same address again cancels the older link.
- If the inviter loses the right to invite, their open invitations are cancelled.
- A business can have up to 50 open invitations.

## Demo sign-in

The demo uses staff rows with made-up phone numbers. The code works like this:

- It has 6 digits, lives for 5 minutes and works once. After 5 wrong tries it is dead.
- Only a keyed hash of it is stored.
- It is returned to the browser only for staff of a demo restaurant. An unknown number gets the same answer without a code.
- Setting `DEMO_OTP=off` turns the demo sign-in off.

`refuseInDemo` blocks changes that would harm other visitors: team, outlets, business details, publishing, the UPI ID, the review link, and removing a table or replacing its code.

## Roles and permissions

There are nine roles. A person has one role in each business. The matrix below is generated from `src/domain/roles.ts`.

| Permission | Owner | Organization admin | Manager | Branch manager | Cashier | Waiter | Kitchen | Marketing | Accountant |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| `floor:view` | yes | yes | yes | yes | yes | yes |  |  |  |
| `kitchen:view` | yes | yes | yes | yes |  | yes | yes |  |  |
| `requests:resolve` | yes | yes | yes | yes | yes | yes |  |  |  |
| `feedback:resolve` | yes | yes | yes | yes |  |  |  |  |  |
| `payments:collect` | yes | yes | yes | yes | yes | yes |  |  |  |
| `owner:view` | yes | yes | yes | yes |  |  |  |  | yes |
| `menu:edit` | yes | yes | yes | yes |  |  |  |  |  |
| `tables:manage` | yes | yes | yes | yes |  |  |  |  |  |
| `customers:view` | yes | yes | yes |  |  |  |  | yes |  |
| `campaigns:send` | yes | yes | yes |  |  |  |  | yes |  |
| `settings:edit` | yes | yes |  |  |  |  |  |  |  |
| `staff:manage` | yes | yes |  |  |  |  |  |  |  |
| `outlet:manage` | yes | yes |  |  |  |  |  |  |  |
| `subscription:manage` | yes |  |  |  |  |  |  |  |  |
| `audit:view` | yes | yes |  |  |  |  |  |  |  |
| `campus:operate` | yes | yes | yes | yes |  | yes | yes |  |  |
| `campus:manage` | yes | yes | yes |  |  |  |  |  |  |
| `demo:reset` | yes |  |  |  |  |  |  |  |  |

What the permissions mean:

| Permission | Allows |
| --- | --- |
| `floor:view` | The floor screen: tables, orders, calls and bills |
| `kitchen:view` | The kitchen display and the status of each dish |
| `requests:resolve` | Marking a guest's call as done |
| `feedback:resolve` | Closing a low-rating alert |
| `payments:collect` | Making a bill, confirming or refusing a payment, freeing a table, taking counter payments |
| `owner:view` | The dashboard and sales reports |
| `menu:edit` | Categories, dishes, prices, availability, menu import |
| `tables:manage` | Tables and their printed codes |
| `customers:view` | Customers, consent and loyalty |
| `campaigns:send` | Offers to customers who agreed |
| `settings:edit` | GST, UPI ID, review link and outlet details |
| `staff:manage` | Invitations, roles and removals |
| `outlet:manage` | Setup, publishing, adding outlets and business details |
| `subscription:manage` | The plan page |
| `audit:view` | The activity log |
| `campus:operate` | The campus counter queue |
| `campus:manage` | Campus report, members, meal groups and counters |
| `demo:reset` | Resetting the demo. It also needs the demo restaurant. |

### Limited to one outlet

A membership can name one outlet. The role then counts only there. That person never gets `staff:manage`, `outlet:manage`, `subscription:manage` or `audit:view`, whatever the role is.

### Who may give a role

| Person | May give, change or remove |
| --- | --- |
| Owner | Every role |
| Organization admin | Every role except owner and organization admin |
| Others | None |

The last owner of a business cannot be removed or given another role.

### Order status

| Move the order to | Roles |
| --- | --- |
| Confirmed, served, cancelled | Owner, organization admin, manager, branch manager, waiter |
| Cooking, ready | The same, and kitchen |

A cashier sees the floor but cannot move orders.

### Where each role starts

| Role | First page |
| --- | --- |
| Kitchen | `/kitchen` |
| Waiter, cashier | `/staff` |
| Marketing | `/owner/customers` |
| Others | `/owner` |

## Pages

| Page | Needs |
| --- | --- |
| `/staff` | `floor:view` |
| `/kitchen` | `kitchen:view` |
| `/owner`, `/owner/reports` | `owner:view` |
| `/owner/menu` | `menu:edit` |
| `/owner/qr` | `tables:manage` |
| `/owner/customers`, `/owner/loyalty` | `customers:view` |
| `/owner/campaigns` | `campaigns:send` |
| `/owner/settings` | `settings:edit` |
| `/owner/team` | `staff:manage` |
| `/owner/outlets`, `/owner/setup` | `outlet:manage` |
| `/owner/plan` | `subscription:manage` |
| `/owner/activity` | `audit:view` |
| `/cafeteria/queue` | `campus:operate` |
| `/institution`, `/cafeteria/qr` | `campus:manage` |
| `/app`, `/app/new`, `/account` | A signed-in email account |
| `/invite/[token]` | The link. Accepting it needs an account. |
| `/`, `/t/[token]`, `/c/[token]`, `/cafeteria`, `/u/[token]` and the public site | Nothing |

A page hides what a role cannot use. That is only for comfort. Every API route checks the permission again: see [API-REFERENCE.md](API-REFERENCE.md).

## How a check is written

| Helper | Use |
| --- | --- |
| `requireStaff(a, b)` | Any one of the permissions, or a 401 or 403 |
| `asStaff(permission, change, log)` | Check, change and log for one outlet, in one transaction |
| `asOrganization(permission, change, log)` | The same for the whole business. Refused in the demo. |
| `asCampus(permission, change)` | The same for the campus, without a log row |
| `pageStaff(permission, path)` | For pages. Sends the person to sign in or to `/app`. |
| `guestTable(token)` | The table behind a code. A draft outlet answers only its own team. |

Plan limits are a separate check. A feature that is not in the plan gives 402: see [SUBSCRIPTION-BILLING.md](SUBSCRIPTION-BILLING.md).

## The activity log

`audit_logs` records who did it, what they did and when. Owners and organization admins read the last 100 rows at `/owner/activity`.

| Area | Actions |
| --- | --- |
| Business and outlets | `business.created`, `business.changed`, `outlet.added`, `outlet.changed`, `outlet.published`, `outlet.unpublished`, `settings.changed` |
| Team | `team.invited`, `team.invitation_cancelled`, `team.joined`, `team.role_changed`, `team.removed` |
| Menu | `menu.dish_added`, `menu.dish_changed`, `menu.dish_deleted`, `menu.dish_available`, `menu.dish_sold_out`, `menu.imported`, `menu.category_added`, `menu.category_changed`, `menu.category_deleted` |
| Tables and money | `table.added`, `table.removed`, `table.code_replaced`, `table.closed`, `payment.confirmed`, `payment.rejected` |
| Customers | `campaign.sent`, `customer.consent_withdrawn` |

Not logged: sign-ins, order status changes (they are in `order_status_events`), views and exports, and campus changes.

## Limits against guessing

| What | Limit |
| --- | --- |
| Demo sign-in codes | 20 requests and 20 tries in 10 minutes for each address and number |
| Creating a business, accepting an invitation | 10 in 10 minutes for each account |
| Sending invitations | 20 an hour for each business |

Email sign-in, sign-up and password reset have no limit of our own. They depend on the limits of Neon Auth, which were not tested.

## Related documents

[MULTITENANCY.md](MULTITENANCY.md), [PRIVACY-SECURITY.md](PRIVACY-SECURITY.md), [STAFF-HANDBOOK.md](STAFF-HANDBOOK.md), [ADR 0001](ADR/0001-roles-and-plans-in-code.md), [ADR 0004](ADR/0004-email-sign-in-for-teams-demo-code-for-the-demo.md)
