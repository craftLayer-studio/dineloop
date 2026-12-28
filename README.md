# DineLoop

**Live site:** [https://dineloop.craftlayer.store](https://dineloop.craftlayer.store)

DineLoop is CraftLayer's QR ordering product for Indian restaurants and cafes. A guest scans the code on the table, orders in the browser and gets the bill there. The waiter confirms the order, the kitchen cooks from the same slip, and staff confirm the payment. Guests who agree can be invited back.

Several businesses can use it at the same time, each with its own menu, team, guests and plan. One business cannot read another's data. The same app has a working demo of a campus canteen.

> **Release state, 28 December 2026:** the version described here is live. What works, what is tested and what is missing: [docs/IMPLEMENTATION-STATUS.md](docs/IMPLEMENTATION-STATUS.md).

## Try the demo

| Open | What it is | Sign-in |
| --- | --- | --- |
| `/demo` | Pick a table of Juniper Kitchen and order | None |
| `/login` | Choose Owner, Manager, Waiter or Kitchen with one tap | None to type |
| `/cafeteria` | North Campus Canteen, with campus IDs `EMP001`, `STU014` and `VIS001` | None |

Both places are made up. In the demo, payments and WhatsApp messages are simulated. The demo is shared, so do not enter a real phone number.

## Screens

| Address | For |
| --- | --- |
| `/`, `/features`, `/solutions`, `/pricing`, `/security`, `/contact` | Visitors |
| `/t/{code}` | Guests at a table: menu, orders, bill |
| `/staff` | Floor: calls, orders, bills to collect |
| `/kitchen` | Kitchen tickets by station |
| `/owner` and below | Today, reports, menu, table codes, customers, campaigns, loyalty, setup, settings, team, outlets, plan, activity |
| `/auth/sign-up`, `/app`, `/account` | Own account, businesses and outlets |
| `/cafeteria`, `/c/{code}`, `/cafeteria/queue`, `/institution` | Campus demo |

## What does not exist yet

Online payment, WhatsApp sending to real guests, plan checkout, POS links, kitchen printing, inventory, dish photo upload, dish add-ons, refunds and Hindi. The full list with evidence is in [docs/IMPLEMENTATION-STATUS.md](docs/IMPLEMENTATION-STATUS.md).

## Prices

| Plan | Month | Year | Adds |
| --- | --- | --- | --- |
| Starter | ₹999 | ₹9,999 | Ordering, floor, kitchen, bill, guest list, reports. One outlet. |
| Growth | ₹2,499 | ₹24,999 | Stamps, the wheel and campaigns. One outlet. |
| Pro | ₹4,999 per outlet | ₹49,999 per outlet | Several outlets |

Before 18% GST. 14-day trial of Growth, no card, no commission. Source: `src/domain/plans.ts`. More: [docs/PRICING-AND-REVENUE.md](docs/PRICING-AND-REVENUE.md).

## Stack

- Next.js 16 App Router, React 19, TypeScript
- Astryx UI with the `dineloop` theme
- Drizzle ORM on Neon Postgres, through Cloudflare Hyperdrive. PGlite for local work and tests.
- Neon Auth (Better Auth) for email accounts
- OpenNext on a Cloudflare Worker
- Vitest, GitHub Actions

## Run it locally

```bash
pnpm install
DATABASE_URL= pnpm dev
```

Open [http://localhost:3101/demo](http://localhost:3101/demo).

With an empty `DATABASE_URL` the app uses a local file database in `./.data/pglite`, creates the tables and fills in the demo. **If `DATABASE_URL` is set, the app connects to that database and runs the migrations on it at the first request.** Never point it at production from your machine.

Email accounts need the Neon Auth settings. Copy `.env.example` to `.env.local` and read [docs/ENVIRONMENT-VARIABLES.md](docs/ENVIRONMENT-VARIABLES.md).

## Check your work

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## Release

| Push to | Runs | Result |
| --- | --- | --- |
| `staging` | `.github/workflows/staging.yml` | Worker `dineloop-staging`, with its own database branch and secrets |
| `main` | `.github/workflows/deploy.yml` | Worker `dineloop`, the live site |

Both run the checks, stop if the database lacks a migration of the build, deploy, and then open four pages of the site to check it. Migrations are run by a person, never by the workflow. Read [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) before the first release.

## Documents

**Start here**

| File | What is inside |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Rules, commands and map for AI agents and new teammates |
| [docs/PITCH.md](docs/PITCH.md) | 12-minute pitch script |
| [docs/IMPLEMENTATION-STATUS.md](docs/IMPLEMENTATION-STATUS.md) | What is built, tested, blocked or missing |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | What changed |

**Product**

| File | What is inside |
| --- | --- |
| [docs/SAAS-VISION.md](docs/SAAS-VISION.md) | What DineLoop is and is not |
| [docs/PRODUCT-REQUIREMENTS.md](docs/PRODUCT-REQUIREMENTS.md) | What each part must do |
| [docs/PRODUCT-ROADMAP.md](docs/PRODUCT-ROADMAP.md) | Order of work |
| [docs/PRICING-AND-REVENUE.md](docs/PRICING-AND-REVENUE.md) | Plans, trial, open ideas |
| [docs/GO-TO-MARKET.md](docs/GO-TO-MARKET.md) | First customers, short version |
| [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md) | Design brief and design system |

**Using it**

| File | What is inside |
| --- | --- |
| [docs/RESTAURANT-ONBOARDING.md](docs/RESTAURANT-ONBOARDING.md) | From sign-up to the first paid order |
| [docs/STAFF-HANDBOOK.md](docs/STAFF-HANDBOOK.md) | Waiter, cashier, kitchen, manager |
| [docs/USER-GUIDE.md](docs/USER-GUIDE.md) | Every screen |
| [docs/PLATFORM-ADMIN-GUIDE.md](docs/PLATFORM-ADMIN-GUIDE.md) | Tasks of the DineLoop team |
| [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Problems and fixes |

**Engineering**

| File | What is inside |
| --- | --- |
| [docs/SAAS-AUDIT.md](docs/SAAS-AUDIT.md) | Findings and what was done |
| [docs/SYSTEM-ARCHITECTURE.md](docs/SYSTEM-ARCHITECTURE.md), [docs/ADR/](docs/ADR/) | Structure and decisions |
| [docs/MULTITENANCY.md](docs/MULTITENANCY.md) | How businesses are kept apart |
| [docs/DATABASE-DESIGN.md](docs/DATABASE-DESIGN.md), [docs/ENTITY-RELATIONSHIP-DIAGRAM.md](docs/ENTITY-RELATIONSHIP-DIAGRAM.md) | Tables |
| [docs/AUTHENTICATION-AUTHORIZATION.md](docs/AUTHENTICATION-AUTHORIZATION.md), [docs/API-REFERENCE.md](docs/API-REFERENCE.md) | Sign-in, roles, routes |
| [docs/PRIVACY-SECURITY.md](docs/PRIVACY-SECURITY.md) | Data and protection |
| [docs/PAYMENT-ARCHITECTURE.md](docs/PAYMENT-ARCHITECTURE.md), [docs/SUBSCRIPTION-BILLING.md](docs/SUBSCRIPTION-BILLING.md), [docs/WHATSAPP-INTEGRATION.md](docs/WHATSAPP-INTEGRATION.md) | Money and messages |
| [docs/TESTING-STRATEGY.md](docs/TESTING-STRATEGY.md) | Tests |

**Running it**

[DEPLOYMENT](docs/DEPLOYMENT.md), [ENVIRONMENT-VARIABLES](docs/ENVIRONMENT-VARIABLES.md), [BACKUP-RESTORE](docs/BACKUP-RESTORE.md), [MONITORING-OPERATIONS](docs/MONITORING-OPERATIONS.md), [RUNBOOK](docs/RUNBOOK.md)

**Background research, written before the product**

[01 product plan](docs/01-product-plan.md), [02 problems](docs/02-problems-and-benefits.md), [03 risks](docs/03-pros-cons-risks.md), [04 market](docs/04-market-research.md), [05 pricing](docs/05-pricing-and-revenue.md), [06 go to market](docs/06-go-to-market-and-onboarding.md), [07 repo comparison](docs/07-repo-comparison.md), [08 GoKhana](docs/08-gokhana-business-model.md), [09 cafeteria](docs/09-cafeteria-integration.md), [CanteenOS playbook](docs/canteenos-playbook/README.md). Where these differ from the lists above, the lists above are right.

The product screens on the public pages are taken with `python3 scripts/screens.py WORK_DIR BASE_URL`, and the film on the landing page is made from them with `python3 scripts/film.py WORK_DIR BASE_URL`. Shared modules live in [craftlayer-core](https://github.com/craftLayer-studio/craftlayer-core).

## Licence

Source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE.md). Personal, educational, research and non-profit use is free. **Any commercial use requires a paid licence or written permission from CraftLayer Studio.** See [COMMERCIAL-LICENSE.md](COMMERCIAL-LICENSE.md).

Part of the [CraftLayer Products](https://github.com/craftLayer-studio/craftlayer-products) portfolio.

## Links

- App: [https://dineloop.craftlayer.store](https://dineloop.craftlayer.store)
- Studio: [https://craftlayer.store](https://craftlayer.store)
- Support: [dineloop@craftlayer.store](mailto:dineloop@craftlayer.store)
- Source: [github.com/craftLayer-studio/dineloop](https://github.com/craftLayer-studio/dineloop)
