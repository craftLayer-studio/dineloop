# Implementation status

Checked on 28 December 2026, against the code on `main`.

## How to read this page

Each item has exactly one of these statuses.

| Status | Meaning here |
| --- | --- |
| Not started | No code, or only a database column |
| In progress | Part of it works. The missing part is named. |
| Implemented | Code and screen exist. No automated test covers it. |
| Tested | Code exists and automated tests cover its rules. Tests run against a real Postgres engine in memory, not against the live site. |
| Production-ready | Runs in production and was checked there |
| Blocked by external credentials | Cannot be finished without an outside account |
| Requires legal/accounting review | Works in code, but a professional must check it before real use |

**The version on this page is live since the evening of 28 December 2026.** `https://dineloop.craftlayer.store/api/health` answers `{"ok":true,"migrations":8}`, and the public pages, the demo, sign-up and sign-in open. A status still says **Tested** where only automated tests or staging prove the item. On production only opening the pages and the demo reset were checked, not a full visit by hand.

**Test run:** 335 tests in 41 files passed on 28 December 2026. That run has no browser test. The same day `scripts/e2e.mjs` ran against the staging site: 95 of 95 checks passed. Test paths below are inside `src/`.

## Summary

| Phase | Accepted? | Why |
| --- | --- | --- |
| 0 Audit | Yes | The audit is written |
| 1 Foundation | Met on staging | `scripts/e2e.mjs` signs up two businesses, runs both at the same time and tries to cross over 18 ways in each direction. All 95 checks passed on staging on 28 December 2026. |
| 2 Operations | Met on staging, without modifiers | The same script runs a full visit in both businesses, from sign-up to a paid bill. Modifiers are missing. |
| 3 Payments | In part | A bill closes only when staff confirm. There is no payment provider. |
| 4 Guests and growth | No | No message can be sent for real |
| 5 Plans | In part | The server enforces plans. Nobody can buy one on the site. |
| 6 Advanced | No | Only several outlets are built |
| 7 Campus | No | Works for the demo campus only |
| 8 Launch | No | The load test and alerts are open |

## Phase 0: audit

| Item | Status | Evidence | Missing |
| --- | --- | --- | --- |
| Inspect the repository | Implemented | [SAAS-AUDIT.md](SAAS-AUDIT.md) | |
| Run the existing checks | Implemented | 335 tests pass | |
| Inspect the deployed demo | In progress | Addresses checked by request only | No click-through of the live pages in a browser |
| Map features to code | Implemented | This page | |
| Find incomplete and insecure parts | Implemented | [SAAS-AUDIT.md](SAAS-AUDIT.md) | |
| Review database and migrations | Implemented | [DATABASE-DESIGN.md](DATABASE-DESIGN.md) | |
| Feature matrix | Implemented | This page | |
| Dependencies between features | Implemented | [PRODUCT-ROADMAP.md](PRODUCT-ROADMAP.md) | |
| Baseline | Implemented | [SAAS-AUDIT.md](SAAS-AUDIT.md) | |

## Phase 1: foundation

| Item | Status | Evidence | Missing |
| --- | --- | --- | --- |
| Unified authentication | In progress | `/auth/sign-in`, `/auth/sign-up`, `/auth/forgot-password`, `/account`; `lib/next-path.test.ts` | Email accounts run at Neon Auth and have no automated test here. The demo keeps its own sign-in. No two-step sign-in. |
| Organization and tenant model | Tested | `server/store/organizations.test.ts`, migration `0005_tenancy.sql` | No screen for brands |
| Membership management | Tested | `/owner/team`, `/invite/[token]`; `server/store/organizations.test.ts` | Invitations are links to copy. No email is sent. |
| Roles and permissions | Tested | `domain/roles.test.ts`, `components/nav.test.ts` | Roles are fixed. No custom roles. |
| Restaurant onboarding | Tested | `/app/new`, `/owner/setup`; `server/store/organizations.test.ts` | Logo, opening hours, service charge |
| Tenant context | Tested | `server/store/isolation.test.ts` | |
| PostgreSQL row-level security | Tested | `server/store/isolation.test.ts`, migration `0006_row_level_security.sql` | On in staging and production: 0 tables without it |
| Distributed rate limiting | Tested | `server/rate-limit.test.ts` | Not tried under real load |
| Security hardening | Tested | `server/same-origin.test.ts`, `server/log.test.ts`; findings in [SAAS-AUDIT.md](SAAS-AUDIT.md) | Some findings are open. No outside audit. |
| Audit logs | Tested | `/owner/activity`; `server/store/organizations.test.ts`, `components/business/audit-text.test.ts` | Campus changes are not logged. The screen shows the last 100 entries. |

**Acceptance:** two businesses that cannot see each other's data. Passed in `isolation.test.ts`, including changed IDs, raw SQL and parallel requests. Not yet passed on a deployed site.

## Phase 2: restaurant operations

| Item | Status | Evidence | Missing |
| --- | --- | --- | --- |
| Full menu editor | Tested | `/owner/menu`; `server/store/admin.test.ts`, `domain/menu-edit.test.ts`, `domain/menu-import.test.ts` | Own dish photos |
| Item modifiers | Not started | | Sizes and a note exist. Paid add-ons do not. |
| Table management | Tested | `/owner/qr`; `server/store/admin.test.ts` | Sections, joining and moving tables |
| Floor management | Tested | `/staff`; `domain/table.test.ts`, `server/store/payments.test.ts` | Waiter assignment |
| Staff management | Tested | `/owner/team`; `server/store/organizations.test.ts` | Shifts |
| Order lifecycle | Tested | `domain/order.test.ts`, `server/store/store.test.ts` | Changing an order after it is placed |
| Kitchen display | Tested | `/kitchen`; `server/store/store.test.ts`, `components/service/tickets.test.ts` | Sound, recall, own stations |
| Waiter application | Tested | `/staff`; `server/store/payments.test.ts` | Order entry made for waiters |
| Real-time updates | In progress | `lib/live.ts` asks every 2.5 seconds | A push connection. The two-second goal has not been measured. |
| Operational reports | Tested | `/owner`, `/owner/reports`; `server/store/reports.test.ts`, `domain/report.test.ts`, `server/report-csv.test.ts` | Table turnover, kitchen speed. Very large totals can fail, see the audit. |

**Acceptance:** a simulated service from onboarding to closing. The parts pass in separate tests: onboarding in `organizations.test.ts`, the visit in `store.test.ts`, closing in `payments.test.ts`. `scripts/e2e.mjs` also runs it from start to end on staging: sign-up, setup, order, kitchen, bill, confirmed payment (28 December 2026, all checks passed).

## Phase 3: payments and finance

| Item | Status | Evidence | Missing |
| --- | --- | --- | --- |
| Payment-provider adapter | Blocked by external credentials | [PAYMENT-ARCHITECTURE.md](PAYMENT-ARCHITECTURE.md) | No provider code exists |
| Sandbox checkout | Blocked by external credentials | | Needs a Razorpay or Cashfree test account |
| Verified webhooks | Blocked by external credentials | | Needs the same account |
| Payment state machine | Tested | `server/store/payments.test.ts`: due, claimed, confirmed or refused | Provider states |
| Refunds | Not started | | |
| Reconciliation | Not started | | Reports show totals per method. Nothing compares them with the bank. |
| Receipts | In progress | Bill on the guest's phone, `components/guest/BillSlip.tsx` | Email, print, download |
| Billing configuration | Requires legal/accounting review | `/owner/settings`: GST percent, UPI ID, GSTIN; `server/store/admin.test.ts` | Service charge. An accountant must check the GST treatment. |
| Financial reporting | Tested | `/owner/reports`; `server/store/reports.test.ts` | Day-end closing |

**Acceptance:** a payment succeeds only by provider confirmation or by staff. The staff half passes in `payments.test.ts`. The provider half does not exist. The demo restaurant marks payments by a tap, and says "simulated".

## Phase 4: guests and growth

| Item | Status | Evidence | Missing |
| --- | --- | --- | --- |
| Customer profiles | In progress | `/owner/customers`; `server/store/growth.test.ts` | Profile page, notes, search, export, deletion |
| Consent system | Tested | `server/store/growth.test.ts`, `domain/growth.test.ts`, `/u/[token]` | A lawyer has not reviewed the text. The number is not proven. |
| Real WhatsApp integration | Blocked by external credentials | `server/messaging.ts` has only the simulated sender | See [WHATSAPP-INTEGRATION.md](WHATSAPP-INTEGRATION.md) |
| Loyalty | Tested | `/owner/loyalty`; `server/store/growth.test.ts` | Rules an owner can change |
| Coupons | Tested | `server/store/growth.test.ts`, `domain/growth.test.ts` | Coupons an owner creates by hand |
| Campaign builder | In progress | `/owner/campaigns`; `server/store/growth.test.ts` | Works in the demo only. No scheduling, no contact limit, no cost estimate. |
| Customer segmentation | Tested | `domain/growth.test.ts` | Own segments |
| Delivery tracking | Blocked by external credentials | | The demo list says "simulated". Nothing is marked as delivered. |
| Campaign attribution | Tested | `server/store/growth.test.ts` | Counts bills with a campaign coupon only |

**Acceptance:** not met. No campaign can go out through a real service.

## Phase 5: plans and billing of DineLoop itself

| Item | Status | Evidence | Missing |
| --- | --- | --- | --- |
| Subscription management | In progress | `/owner/plan` | A plan is switched on by hand in the database |
| Pricing plans | Tested | `/pricing`, `domain/plans.ts`; `domain/plans.test.ts` | |
| Trial system | Tested | `domain/plans.test.ts`, `server/store/organizations.test.ts` | Reminder messages |
| Subscription checkout | Blocked by external credentials | "Ask for Growth" opens an email | Needs the payment account |
| Renewals | Blocked by external credentials | | Same |
| Entitlements | Tested | `server/store/organizations.test.ts`, `domain/plans.test.ts` | |
| Usage metering | Not started | | |
| Add-ons | Not started | | |
| Billing invoices | Not started | | Also needs an accountant's review |
| Upgrade and downgrade | In progress | By email and by hand | A button that does it |

**Acceptance:** plans are enforced by the server in tests: a plan without loyalty or several outlets is refused. Not tried with two paying customers.

## Phase 6: advanced

| Item | Status | Evidence | Missing |
| --- | --- | --- | --- |
| Inventory | Not started | | |
| Recipe costing | Not started | | |
| Multi-outlet | Tested | `/owner/outlets`; `server/store/organizations.test.ts` | Shared menu, combined report |
| Multi-brand | Not started | A `brands` table exists | Every screen |
| POS integrations | Not started | | Will need a partner account |
| Advanced analytics | Not started | | |
| Printing | Not started | Only table codes can be printed, from the browser | Kitchen tickets and bills |
| Enterprise administration | Not started | See [PLATFORM-ADMIN-GUIDE.md](PLATFORM-ADMIN-GUIDE.md) | Every screen |

## Phase 7: campus

| Item | Status | Evidence | Missing |
| --- | --- | --- | --- |
| Institution onboarding | Not started | | Only the demo campus exists |
| Members | Tested | `/institution`; `server/store/cafeteria.test.ts` | Sign-in for members. A code alone is enough to order. |
| Vendors | In progress | Each counter has a vendor name | Vendor accounts and reports |
| Meal entitlements | Tested | `domain/cafeteria.test.ts`, `server/store/cafeteria.test.ts` | |
| Subsidy ledger | Tested | `server/store/cafeteria.test.ts` | |
| Pickup | Tested | `/cafeteria/queue`; `server/store/cafeteria.test.ts` | A display for waiting people |
| Institutional reconciliation | Requires legal/accounting review | `/institution` shows what the institution owes for the day | Settlement is not built, and must not be before that review |

## Phase 8: launch

| Item | Status | Evidence | Missing |
| --- | --- | --- | --- |
| Security review | Implemented | [SAAS-AUDIT.md](SAAS-AUDIT.md), [PRIVACY-SECURITY.md](PRIVACY-SECURITY.md) | An outside test. Open findings are listed there. |
| Load testing | Not started | | |
| Backup restoration test | Implemented | Done once on a copy of staging, 28 December 2026: [BACKUP-RESTORE.md](BACKUP-RESTORE.md) | Only row counts were compared. Not tried with much data, or with the app on the restored copy. |
| Monitoring | In progress | `/api/health`; `server/health.test.ts`; Worker logs are on | Alerts and an uptime check |
| Production integration configuration | Blocked by external credentials | [ENVIRONMENT-VARIABLES.md](ENVIRONMENT-VARIABLES.md) | Payment, WhatsApp and SMS accounts |
| Runbooks | Implemented | [RUNBOOK.md](RUNBOOK.md) | Not practised |
| Smoke tests | Implemented | `.github/workflows/deploy.yml` checks four pages after each deploy | |
| Launch checklist | In progress | Next section | |

## Ready for a controlled launch?

These are the brief's own conditions.

| Condition | Today |
| --- | --- |
| A new restaurant can register by itself | Works on staging in `scripts/e2e.mjs`. The page is live. Nobody has signed up there yet. |
| It can set up and publish | Tested |
| It can make a menu and table codes | Tested |
| Guests can place real orders | Tested |
| Staff and kitchen can work with them | Tested |
| It can accept verified payments | By staff confirmation only |
| It can issue reliable receipts | No. The bill is on the screen only, and the format is not reviewed. |
| Guest data stays separate | Tested. Row-level security is on in production. |
| Consent is collected and managed | Tested. Legal review open. |
| WhatsApp messages are delivered | No |
| Loyalty and campaigns | Loyalty yes, campaigns in the demo only |
| Accurate reports | Tested, with one known limit on very large totals |
| It can buy a subscription | No |
| Plans enforced by the server | Tested |
| Several businesses at once | Tested on staging with two businesses at once |
| Migrations and backups verified | Rehearsed on a copy, then run on production. All row counts stayed the same. |
| Monitoring and recovery | Written. Alerts missing. |
| Automated checks pass | Yes, on this machine |
| Production setup documented | [DEPLOYMENT.md](DEPLOYMENT.md) |
| No demo behaviour in real restaurants | Simulated payments and the on-screen code work only at demo restaurants |

**Answer:** not ready for a commercial launch. Ready to show, and close to a first supervised pilot once an accountant has looked at the bill.
