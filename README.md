# DineLoop

**Live demo:** [https://dineloop.craftlayer.store](https://dineloop.craftlayer.store)

DineLoop is CraftLayer’s QR ordering product for Indian restaurants, cafes and campus cafeterias. A guest scans a table or counter QR, orders in the browser, and pays by UPI. The kitchen sees the slip, the waiter or counter staff close the ticket, and a paid visit can become a consented regular through loyalty, a spin of the wheel and WhatsApp offers.

The same app also runs a cafeteria first slice: campus counters, pickup tokens, meal subsidies, staff-confirmed counter pay, institution admin and a printable cafeteria QR sheet.

This repository is the product home. Cafeteria mode follows the institution job described in the GoKhana research and the imported CanteenOS playbook. Comparison: [docs/07-repo-comparison.md](docs/07-repo-comparison.md).

## What the live demo includes

| Surface | URL | Sign-in |
|---|---|---|
| Restaurant landing and table QRs | `/` | None |
| Guest menu, order and bill | `/t/{table}` | None |
| Cafeteria counters and pickup | `/cafeteria` | None for the menu; member code at checkout |
| Staff phone OTP | `/login` | Demo OTP is shown on screen |
| Waiter floor | `/staff` | Waiter |
| Kitchen display, including per-item station status | `/kitchen` | Kitchen |
| Cafeteria queue | `/cafeteria/queue` | Kitchen |
| Owner dashboard, GST/UPI settings, table QR sheet | `/owner` | Owner |
| Institution report, members, outlets and meal groups | `/institution` | Owner |
| Cafeteria counter QR sheet | `/cafeteria/qr` | Owner |
| Email account (Managed Better Auth) | `/auth/sign-in` | Email |

Juniper Kitchen in Pune and North Campus Canteen are made-up demo sites. Payments and WhatsApp messages are simulated.

## Stack

- Next.js 16 App Router, React 19, TypeScript
- Astryx UI, Drizzle ORM
- Neon Postgres through Cloudflare Hyperdrive; PGlite for a local file database
- Neon Managed Better Auth for email accounts; staff demo still uses phone OTP
- OpenNext on a Cloudflare Worker at `dineloop.craftlayer.store`
- GitHub Actions: CI on every pull request, deploy to the Worker on `main`

## Who it is for

| Segment | Fit | Why |
|---|---|---|
| Independent cafes and casual-dining restaurants, 8–40 tables, Tier 1–2 cities | Primary | Waiter shortage, high repeat potential, owner decides alone |
| Bars, pubs, microbreweries | Primary | High ticket size, repeat-driven, upsell-heavy menus |
| QSR / food courts with token counters | Secondary | Self-ordering cuts queue time; token display |
| Cloud kitchens | Secondary | Direct ordering without aggregator commission |
| Campus, workplace and food-court cafeterias | First expansion | Institution admin, multi-outlet ordering, subsidy rules |

## Pricing summary

| Plan | INR / month (billed yearly) | USD equivalent | For |
|---|---|---|---|
| Starter | ₹999 (₹9,999/yr) | ~$11 | QR ordering + KDS + waiter app + basic CRM, 1 outlet |
| Growth (recommended) | ₹2,499 (₹24,999/yr) | ~$28 | + WhatsApp marketing, games, loyalty, review funnel, direct ordering, GST billing |
| Pro | ₹4,999 (₹49,999/yr) per outlet | ~$57 | + inventory/recipe costing, multi-outlet, POS/aggregator integrations, staff |

One-time setup with printed QR standees: ₹4,999 (waived on annual Growth). Details: [docs/05-pricing-and-revenue.md](docs/05-pricing-and-revenue.md).

## Run locally

Copy `.env.example` to `.env.local`. For Neon, set the pooled `DATABASE_URL`, the direct `DATABASE_URL_UNPOOLED`, `NEON_AUTH_BASE_URL`, and a 32+ character `NEON_AUTH_COOKIE_SECRET`. Leave `DATABASE_URL` empty to use the local PGlite file database.

```bash
pnpm install
pnpm db:migrate
pnpm dev
```

Open [http://localhost:3101](http://localhost:3101). Staff screens use phone OTP at `/login`. Email accounts use `/auth/sign-in`. Cafeteria demo: `/cafeteria`.

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Rebuild the landing intro film with `bash scripts/render-intro.sh`. The files land in `public/demo/`.

## Deploy

Pushes to `main` run [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) and publish the Worker. The repository needs:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Runtime secrets stay on the Worker: `SESSION_SECRET` and `NEON_AUTH_COOKIE_SECRET`. Database migrations are applied separately against Neon; the deploy job does not migrate.

Manual deploy from a machine with Wrangler login:

```bash
pnpm cf:deploy
```

## Documents

| File | What is inside |
|---|---|
| [AGENTS.md](AGENTS.md) | Context, glossary, decisions, open questions for AI agents |
| [docs/01-product-plan.md](docs/01-product-plan.md) | Vision, personas, journeys, P0/P1/P2 features, data model |
| [docs/02-problems-and-benefits.md](docs/02-problems-and-benefits.md) | Problem, solution and benefit per stakeholder |
| [docs/03-pros-cons-risks.md](docs/03-pros-cons-risks.md) | Pros, cons, risks with mitigations |
| [docs/04-market-research.md](docs/04-market-research.md) | Market size, competitors, pricing, regulation |
| [docs/05-pricing-and-revenue.md](docs/05-pricing-and-revenue.md) | Tiers, add-ons, unit economics |
| [docs/06-go-to-market-and-onboarding.md](docs/06-go-to-market-and-onboarding.md) | First customers, sales script, onboarding |
| [docs/07-repo-comparison.md](docs/07-repo-comparison.md) | DineLoop vs the CanteenOS playbook |
| [docs/08-gokhana-business-model.md](docs/08-gokhana-business-model.md) | GoKhana monetisation and what to copy |
| [docs/09-cafeteria-integration.md](docs/09-cafeteria-integration.md) | Cafeteria-mode first slice |
| [docs/canteenos-playbook/](docs/canteenos-playbook/README.md) | Imported CanteenOS handbook |
| [DESIGN.md](DESIGN.md) | Order-slip visual system |
| [docs/PITCH.md](docs/PITCH.md) | 12-minute demo script for a live pitch |

Shared platform modules: [craftlayer-core](https://github.com/craftLayer-studio/craftlayer-core).

## Licence

Source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE.md). Personal, educational, research and non-profit use is free. **Any commercial use requires a paid licence or written permission from CraftLayer Studio.** See [COMMERCIAL-LICENSE.md](COMMERCIAL-LICENSE.md).

Part of the [CraftLayer Products](https://github.com/craftLayer-studio/craftlayer-products) portfolio.

## Links

- App: [https://dineloop.craftlayer.store](https://dineloop.craftlayer.store)
- Studio: [https://craftlayer.store](https://craftlayer.store)
- Support: [dineloop@craftlayer.store](mailto:dineloop@craftlayer.store)
- Source: [github.com/craftLayer-studio/dineloop](https://github.com/craftLayer-studio/dineloop)
