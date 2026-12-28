# Changelog

What changed for the people who use or run DineLoop. Newest first. There are no version numbers. A release is a commit on `main`.

## Not yet on production

On `main` locally and on the `staging` branch since 2026-12-28. Production still runs commit `0d900d9`. Move this part under a date when it goes live.

### New

- Businesses can sign up by email, create their first outlet and start a 14-day Growth trial.
- Teams: invitations by email, nine roles, access to all outlets or to one.
- A guided setup: profile, menu, tables, UPI ID, then open to guests. A draft outlet does not take orders.
- Several outlets under one business on the Pro plan, with a switch between them.
- Menu import from pasted text.
- Sales reports for 7, 30 and 90 days, with a CSV file.
- An activity log for owners and admins.
- Staff can make a bill for a table, and free a table that left without paying. The unpaid amount is logged.
- Public pages for features, solutions, prices, security, contact and legal texts, and a demo page.
- `/api/health`, a staging environment, and a check of the live site after each deploy.

### Changed

- **At a real outlet, a guest's tap no longer marks a bill as paid.** It asks staff to check. Only staff can confirm. The demo still simulates the payment.
- A payment is refused when the share has changed since the guest saw it.
- All guest, floor, kitchen, owner and campus screens were redesigned.
- The demo sign-in is one tap on a role. Phone codes work for the demo only.
- Every guest gets the same link to the Google review page, whatever they rated.
- Loyalty and campaigns depend on the plan. Ordering never does.
- Campaigns at real outlets are refused until WhatsApp is connected.
- Public pages are built once and served as files.

### Security

- Row-level security in the database for every table. Each request runs as a role that sees one business only.
- "Reset demo" deletes the demo and nothing else. Before, it emptied the tables of every restaurant.
- Rate limits are counted in the database and hold across all Worker instances.
- Writes from other websites are refused. Security headers are set on every page.
- An invitation works once, for seven days, and only with a proven email.
- Personal data is kept out of error logs.
- Demo sign-in codes allow five tries, also when they are sent at the same moment.

### For operators

- Migrations `0005_tenancy`, `0006_row_level_security` and `0007_keep_businesses`. They only add. Run them before the code goes live.
- Switch Hyperdrive caching off on production in the same release.
- Read the warning about older versions before any rollback: [DEPLOYMENT.md](DEPLOYMENT.md#migrations-0005-to-0007-and-the-version-before-them).
- A deploy stops when the database lacks a migration of the build.

## 2026-12-28

- New landing page, new typefaces, new search metadata, and a pitch guide.
- Demo screens rebuilt around the order slip.
- A script that takes screenshots of the live screens.

## 2026-12-27

- First release on Neon Postgres and Cloudflare Workers, with email accounts by Neon Auth.
- Kitchen status for each dish, cash collected by waiters, campus counters with subsidies, and the campus admin screen.
- Intro film on the landing page.
- Deploys from `main` by GitHub Actions.

## 2026-11-24 to 2026-11-26

- Product plans, market research, prices and the licence. No code yet.
