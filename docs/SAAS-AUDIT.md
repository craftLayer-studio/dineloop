# SaaS audit (Phase 0)

This audit compares DineLoop at commit `0d900d9` with what a paid, multi-tenant product needs. It lists each problem, how serious it was, where it was, and what this release did about it. Two reviews of the new code (security and React) follow, with the findings that are still open.

Date of the audit: 2026-12-28. The findings come from reading the code, not from a penetration test.

Severity:

- **Critical**: another business's data or money could be lost, exposed or misreported.
- **High**: a real control was missing or a main job could not be finished.
- **Medium**: a weakness with a limited effect, or one that needs unusual conditions.
- **Low**: small, but worth fixing.

## What the app was at `0d900d9`

DineLoop was a working demo of one made-up restaurant (Juniper Kitchen) and one made-up campus (North Campus Canteen).

What already worked:

- A guest could scan a table code, order, ask for the bill, split it and see a simulated payment.
- Staff had a floor screen, a kitchen display and an owner dashboard.
- Customers, consent records, loyalty stamps, coupons, a prize wheel and simulated WhatsApp campaigns existed.
- A campus counter could take orders, apply a meal subsidy and call pickup tokens.
- Money was stored as whole paise. Order lines were copies, so later menu edits did not change old bills.

What a paid product needed and did not have:

- No organizations, no sign-up for a business, no team invitations, no plan or trial.
- Four roles only: owner, manager, waiter and kitchen.
- One restaurant was kept apart from another by query filters in code, with nothing behind them in the database.
- No audit log, no health check, no staging copy, and no check that the database matched the build.

## Findings in the old code

| # | Severity | Finding | Where (at `0d900d9`) | What this release did |
| --- | --- | --- | --- | --- |
| 1 | Critical | Resetting the demo truncated `restaurants`, `otp_challenges` and `cafeteria_sites` with `cascade`. One tap would have deleted every restaurant in the database. | `src/server/seed-db.ts` | `wipeDemo` deletes only the rows of the demo restaurant and demo campus. A test checks that another business survives. The reset is rate limited. |
| 2 | Critical | The sign-in code came back in the answer for any active staff phone number, unless `DEMO_OTP=off` was set. Anyone who knew a number could sign in. | `src/server/store/auth.ts` | On-screen codes work only for staff of a demo restaurant. Real teams sign in by email. See [ADR 0004](ADR/0004-email-sign-in-for-teams-demo-code-for-the-demo.md). |
| 3 | Critical | A guest's tap on "Pay" marked the share as paid at any restaurant, although no money had been checked. | `payShare` in `src/server/store/table-service.ts` | At a real outlet the tap records a claim with status `pending`. Staff confirm or refuse it. The demo still simulates success and says so. See [ADR 0003](ADR/0003-manual-payment-confirmation.md). |
| 4 | High | Campus screens accepted any staff member with a kitchen or owner permission and always worked on the demo campus. | `src/app/api/cafeteria/**`, `src/app/api/institution/**` | New permissions `campus:operate` and `campus:manage`. `asCampus` finds the campus of the person's own organization, and row-level security limits the queries to it. |
| 5 | High | Wrong sign-in codes were counted with a read and then a write. Parallel guesses could get past the limit. | `src/server/store/auth.ts` | One statement counts the attempt and checks the limit. A code works once. |
| 6 | High | If `SESSION_SECRET` was missing in production, the app used a secret that is in the source code. | `src/server/store/auth.ts` | The app refuses to sign or read sessions in production without a secret of at least 16 characters. |
| 7 | High | Tenant separation depended only on every query having the right filter. | all of `src/server/store/` | Migration `0006` turns on row-level security for every table. See [MULTITENANCY.md](MULTITENANCY.md). |
| 8 | Medium | Rate limits were counted in the memory of one process. On Workers each instance counted separately. | `src/server/rate-limit.ts` | Counters are in Postgres and shared. Keys are hashed. |
| 9 | Medium | No check for writes sent from another website, no security headers, no way to end sessions, no audit log. | whole app | `src/middleware.ts` refuses foreign writes. `next.config.ts` sets the headers. `session_epoch` and "sign out everywhere" end sessions. `audit_logs` records changes. |
| 10 | Medium | Hyperdrive cached query results, so a screen could show old rows. A `freshRead` workaround covered some reads. | `src/server/db/client.ts` | The workaround is gone. This build needs query caching to be **off** on the Hyperdrive configuration. That is a setting outside the code: see [DEPLOYMENT.md](DEPLOYMENT.md). |
| 11 | Low | The Worker ran near the visitor, far from the database, so each query crossed the distance. | `wrangler.jsonc` | `placement.region` runs it next to the database in Singapore. |
| 12 | Medium | No health check, no staging copy, no check after a deploy. | `.github/workflows/` | `GET /api/health`, a staging Worker with its own database branch, a check of the live site after a deploy, and a stop when the database lacks a migration. |

## Security review of the new code

The review looked at every route and store function. It found no way to read or write another tenant's rows. It did find the following.

| # | Severity | Finding | Status |
| --- | --- | --- | --- |
| 1 | High | An admin limited to one outlet could act on the whole business: team, outlets and activity log. | **Fixed.** `allows` in `src/domain/roles.ts` removes the four whole-business permissions from anyone limited to one outlet. |
| 2 | High | An invitation could be accepted by an account whose email was never proven. | **Fixed.** The invited address must match and must be proven, with a code sent to it if needed. |
| 3 | High | Phone numbers typed by visitors into the shared demo could be read by the next visitor. | **Fixed.** Numbers in the demo are masked in answers. |
| 4 | Medium | Typing someone else's number showed their name and could change their name or consent. | **Partly fixed.** A first save on a known number cannot rename the person or withdraw consent, and the name is not returned. The stamp count and consent state of a typed number are still visible. Closing this needs a code sent to the phone, which is not built. |
| 5 | Medium | An open invitation stayed valid after the person who sent it lost the right to invite. | **Fixed.** It is cancelled when the inviter is changed or removed. |
| 6 | Medium | Visitors could spoil the shared demo for others. | **Partly fixed.** Removing a table, replacing a table code, changing the UPI ID or review link, and "sign out everywhere" are refused or limited there. Menu and GST changes stay open on purpose until the next reset. |
| 7 | Medium | A failed query wrote its values, which can hold phone numbers, to the log. | **Fixed.** `src/server/log.ts` drops them. |
| 8 | Medium | A campus order needs only an employee code. Someone who knows a colleague's code can use up their meal subsidy. | **Open.** Only the demo campus exists today. This must be solved before a real campus goes live. |
| 9 | Low | Signing out of a workspace left the email account signed in. | **Fixed.** |
| 10 | Low | Kitchen staff could confirm money at a campus counter, and an accountant could close a feedback alert. | **Fixed** with `payments:collect` and `feedback:resolve`. |
| 11 | Low | An admin could replace an invitation that an owner had sent for a higher role. | **Fixed.** |
| 12 | Low | A request with a made-up code still wrote a rate-limit row. | **Partly fixed.** Table routes check the code first. `POST /api/c/[token]/orders`, `POST /api/c/[token]/quote` and `POST /api/auth/otp` still count first. |
| 13 | Low | A coupon stayed attached to a visit that was never paid. | **Partly fixed.** It is released when staff free the table. Until then it stays held. |

Not covered by this review: an audit of third-party packages, and the rate limits inside Neon Auth.

## React review of the new code

| # | Severity | Finding | Status |
| --- | --- | --- | --- |
| 1 | Critical | A table whose bill was not fully paid could never be freed. | **Fixed.** Staff can close the visit. The unpaid amount goes to the activity log and no payment is recorded. |
| 2 | High | Staff could confirm a payment after the bill had changed to another amount. | **Fixed.** The amount on the screen is sent and must match. Otherwise the answer is 409. |
| 3 | High | A guest who filled a loyalty card never saw the reward code. | **Fixed.** The code shows on the visit that fills the card. |
| 4 | High | Staff could not make a bill for a guest who asked out loud. | **Fixed.** The floor screen can make the bill. |
| 5 | High | Cashiers saw order buttons that always failed. | **Fixed.** Buttons follow the role. |
| 6 | High | Pausing a campus counter hid its open tokens. | **Fixed.** Open tokens are still served. New orders get 409. |
| 7 | High | A cancelled campus order still asked for payment. | **Fixed.** |
| 8 | Medium | A guest's tip and split choice was overwritten by the next refresh. | **Fixed.** |
| 9 | Medium | The bill screen told guests to ask staff to add items, which staff cannot do. | **Fixed by wording.** Adding items to a made bill and staff order entry are not built. |
| 10 | Medium | A dish that sold out while in the tray blocked the order. | **Fixed.** It can be removed. |
| 11 | Medium | A dish that the owner deleted stayed stuck in the tray. | **Fixed.** It can be removed. |
| 12 | Medium | One tap marked money as received. | **Fixed.** Staff confirm in a dialog. |
| 13 | Medium | The campus queue and counter codes always showed the demo campus. | **Fixed.** They show the campus of the person's own organization. |
| 14 | Low | A demo reset that failed looked successful. | **Fixed.** The error is shown. |

## Found while writing this documentation

These were read in the code and not run.

| Severity | Finding | Where |
| --- | --- | --- |
| High | `proxy.ts` in the project root never ran, because the app lives in `src/`. Writes sent from another website reached the routes, where only the sign-in check stopped them. | `src/middleware.ts`. **Fixed**, and answered with 403 on staging. |
| High | The demo reset of the build before this one empties the outlets table, so a rollback could delete every business. | `drizzle/0007_keep_businesses.sql`. **Fixed.** Postgres refuses it. |
| High | A dev server with a real `DATABASE_URL` migrated that database on its first query. | `src/server/db/client.ts`. **Fixed.** Only `pnpm db:migrate` does. |
| Medium | A plan that was switched on never ended. | `src/domain/plans.ts`. **Fixed.** After the paid period it shows "Payment due". |
| Medium | Report sums are cast to a 32-bit integer in paise. A total above ₹2,14,74,836 in one report fails with a 500. | `src/server/store/reports.ts`. **Fixed.** |
| Medium | When a bill is made again, its old shares are deleted, and refused payment claims go with them. Only the activity log keeps a trace. | `saveBill` in `src/server/store/repo.ts` |
| Medium | `POST /api/staff/tables/[tableId]/cash` records a payment without an audit row and without checking the amount. No screen uses it. | **Fixed.** The route is removed. |
| Medium | Campus changes (members, groups, counters, counter payments) are not written to the activity log. | `asCampus` in `src/server/session.ts` |
| Medium | The campus queue loads every order the counter ever had. The dashboard loads all customers, visits and consents on each refresh. Both get slower with history. | `src/server/store/cafeteria.ts`, `src/server/store/crm.ts` |
| Low | One paid visit gives a stamp to every phone number that was typed into it. | `src/server/store/growth.ts`. **Fixed.** A visit takes no more numbers than the table has seats. |
| Low | `GET /api/cafeteria` is public and returns the member codes and names of the demo campus, including names typed by visitors. | `src/app/api/cafeteria/route.ts` |

## Open items, in order

1. Prove who is ordering before a real campus goes live (security 8).
2. Write campus changes to the activity log.
3. Prove a guest's phone number with a code (security 4). This needs a message provider.
4. Load less history in the campus queue and the dashboard.

Not built, and not to be described as built: a payment gateway, real WhatsApp messages, plan checkout, a platform admin screen, creating a campus in the app, SMS sign-in and two-step sign-in.

## Related documents

[SYSTEM-ARCHITECTURE.md](SYSTEM-ARCHITECTURE.md), [MULTITENANCY.md](MULTITENANCY.md), [AUTHENTICATION-AUTHORIZATION.md](AUTHENTICATION-AUTHORIZATION.md), [PRIVACY-SECURITY.md](PRIVACY-SECURITY.md), [IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md), [CHANGELOG.md](CHANGELOG.md)
