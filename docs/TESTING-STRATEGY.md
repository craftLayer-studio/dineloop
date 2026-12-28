# Testing strategy

## Run the checks

```bash
pnpm typecheck
pnpm lint
pnpm test
```

CI runs all three and a build on every pull request and every push to `main`. The deploy workflows run them again before they upload anything.

The store tests are the slow part. On a machine with several cores, run the suite in parts side by side:

```bash
for i in 1 2 3; do pnpm exec vitest run --shard=$i/3 & done; wait
```

Tests never use a real database. `dbMode()` picks an in-memory PGlite whenever Vitest runs, even when `DATABASE_URL` is set.

## What is covered

Result of a full run on 2026-12-28: **311 tests in 39 files, all passed.**

| Area | Tests | What they prove |
|---|---|---|
| `src/domain` | 88 | Money in paise, tax, tip and split, order states, coupons and stamps, consent, plans, roles, phone and GSTIN formats, UPI links, menu import |
| `src/server/store` | 89 | The use cases on real SQL with the real migrations |
| `src/app` | 66 | Titles, descriptions, sitemap, links, headings and icons of the public pages |
| `src/components` | 26 | Navigation per role, guest bill logic, kitchen tickets, wording of the activity log |
| `src/server`, other files | 18 | Rate limits, refusal of writes from other sites, CSV export, log redaction, health check |
| `src/lib` | 13 | Safe return addresses after sign-in |

The store tests run every migration and row-level security, so they test the SQL that production runs. Three files matter most:

- `isolation.test.ts` (15 tests): two businesses work at the same time. The tests try to cross over with a foreign id, with raw SQL that forgets a filter, and with parallel requests. One test fails when a new table lacks row-level security. Another fails when a store function is exported without a tenant scope.
- `payments.test.ts` (11 tests): a guest's tap is never a payment at a real outlet, two staff taps settle a share once, a changed amount is refused, and freeing a table records no payment.
- `organizations.test.ts` (17 tests): invitations, roles, the last owner, and what a lapsed trial locks.

## The end-to-end script

```bash
node scripts/e2e.mjs https://dineloop-staging.campusloop.workers.dev
```

`scripts/e2e.mjs` talks to a running site over HTTP, like two browsers would. Two new businesses sign up, import a menu, open, take an order, claim a payment and confirm it. Then each tries to reach the other: screens, ids, forged cookies, a guest's visit. It also checks an invitation, the limits of a waiter, and that the demo is unchanged. With `E2E_DATABASE_URL` set to the staging database, it reads the email code and accepts the invitation too.

It prints one line per check and ends with exit code 1 when one fails. It refuses to run against the live site, because it leaves its two businesses behind. No workflow runs it: start it by hand after a staging deploy.

## What is not covered

| Gap | Risk |
|---|---|
| No browser tests | A broken button or a layout fault on a phone is found by looking, not by a test |
| The API routes are tested over HTTP by the end-to-end script only, and only the paths it takes | Another route could name the wrong permission. The rules behind the routes are tested |
| Password reset, and email delivery in general, have no test | Neon Auth is a separate service. Check these by hand on staging |
| No coverage measurement | No coverage tool is installed, so no percentage can be given |
| No load test | Nobody knows how many tables one Friday night can carry |
| No automated accessibility test | Checked by review only |
| The test suite uses PGlite, not Neon | Connection pooling, Hyperdrive and the real Postgres version are only exercised on staging |

`scripts/shoot.py` takes screenshots of the main screens at phone and desktop size through Cloudflare. It helps a person look. It compares nothing.

## Rules for new tests

1. Write the test first, and see it fail for the right reason.
2. Test a rule in `src/domain` without a database, and a use case through `src/server/store`.
3. Pass `now` as an argument. Do not depend on the clock.
4. For anything that belongs to a business, add a case where another business tries it.
5. Use made-up names, `example.com` addresses and made-up phone numbers. Never use details of a real customer, and never pay real money in a test.
6. Do not weaken a test to make it pass. The domain tests from before the business accounts are still there and must stay.

## Before a release

The automated checks are not enough on their own. Run the end-to-end script against staging. Then walk through these on a phone and a laptop:

1. Create a business, import a menu, add a table and open the outlet.
2. Order from the phone, confirm and cook the order, make the bill, say it was paid, and confirm it as staff.
3. Invite a second person, accept with the email code, and check that their role hides what it should.
4. With a second business, check that neither sees the other.
5. Open `/demo` and reset it. The two businesses must still be there.

[DEPLOYMENT.md](DEPLOYMENT.md) has the release order.
