# AGENTS.md — DineLoop

Brief for any AI agent or new teammate working on DineLoop. Read this first. Last checked against the code: 28 December 2026.

## Context

1. DineLoop is QR table ordering for Indian restaurants and cafes: guest menu, waiter's floor, kitchen display, bill, guest list with consent, loyalty and campaigns. Many businesses share one app and one database. A campus canteen demo is in the same app.
2. It works beside a POS. It does not replace one, and it is not linked to one yet.
3. The buyer is the owner of an independent outlet with 8 to 40 tables.
4. Published plans: ₹999, ₹2,499 and ₹4,999 a month, or ₹9,999, ₹24,999 and ₹49,999 a year, before GST. Pro is per outlet. 14-day trial. No commission. The source is `src/domain/plans.ts`. Setup fees, message credits and payment revenue in `docs/05` are ideas, not prices.
5. Real people sign in with an email account (`/auth/sign-in`, Neon Auth). The demo has its own one-tap sign-in at `/login`, which works only for the demo restaurant.
6. Not built: payment provider, WhatsApp sending, plan checkout, platform admin screens, POS links, printing, inventory. Do not write that they exist. The truth is in [docs/IMPLEMENTATION-STATUS.md](docs/IMPLEMENTATION-STATUS.md).
7. No pooled wallets, stored value or settlement between vendors without a payment partner, a lawyer and an accountant.

## Commands

| Command | Does |
| --- | --- |
| `DATABASE_URL= pnpm dev` | Runs the app on port 3101 with a local file database and demo data |
| `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` | The four checks. All must pass before a push. |
| `pnpm db:generate` | Writes a migration after a change in `src/server/db/schema.ts` |
| `pnpm db:migrate` | Runs migrations on the database in the environment |
| `pnpm db:seed`, `pnpm db:reset` | Fills in or resets the demo restaurant only |
| `node scripts/check-migrations.mjs BASE_URL` | Compares a running site's database with this build |

If `pnpm` does not start on an old Linux machine, call the tools directly, for example `node_modules/.bin/vitest run`.

**Danger:** if `DATABASE_URL` in `.env.local` points at production, then `pnpm dev`, `db:migrate`, `db:seed` and `db:reset` act on production data. Only the `db:` commands may change a schema (`DINELOOP_MIGRATE`). Set the URL empty for local work. Changing the production database needs the user's approval.

## Where things are

```
src/app/            pages and API routes, kept thin
src/components/     screens: guest/, service/, business/, site/, ui/
src/domain/         pure rules and money, no database, no React
src/server/store/   everything that reads or writes tenant data
src/server/db/      schema, connection, tenant scope
src/server/         session, http helpers, rate limits, messaging, log
drizzle/            migrations
themes/dineloop/    theme source, compiled to src/themes/dineloop/
```

## Architecture rules

1. Put rules in `src/domain` as pure functions with a test. Routes and components call them.
2. Pages and routes never query the database. They call `@/server/store`.
3. Routes use `handle` for answers and errors, and `limit` or `limitSubject` on writes that guests or signed-out people can reach.
4. Money is a whole number of paise. The server works out every amount.
5. Order lines keep the name and price of the moment. Do not join to the menu for old orders.
6. History tables (consents, stamps, subsidy, activity) are append-only.
7. Log errors with `logError`. It drops query values, which can hold phone numbers.
8. Migrations only add. A change that removes something needs a written recovery plan.
9. Every important staff or owner action writes an audit row in the same transaction.
10. Messages go through the interface in `src/server/messaging.ts`. Never mark a simulated message as delivered.

## Tenant rules

1. Never trust an organization, outlet or campus ID from the browser. It comes from the signed-in person or from the table code.
2. Every function that touches tenant data is exported through a wrapper in `src/server/store/index.ts`: `outlet`, `organization`, `atTable`, `campus` or `atCounter`. `isolation.test.ts` fails when a new one is not wrapped or listed there with a reason.
3. The wrappers call `withTenant`, which sets the tenant for one transaction and switches to a database role that row-level security applies to. Do not use `rootDb` for tenant data.
4. A new tenant table needs a tenant column, a policy in its migration and a case in `isolation.test.ts`.
5. Check rights on the server with `requireStaff(...)`, `asStaff`, `asOrganization` or `asCampus`. Hiding a link is not a check.
6. Use `allows(person, permission)`, not `can(role, permission)`, when the person may be limited to one outlet.
7. Paid extras are checked on the server with `hasFeature` or `canAddOutlet`.
8. The demo is shared. Use `refuseInDemo` for anything that one visitor could break for the next.

## UI rules

Read [DESIGN.md](DESIGN.md). In short: Astryx components, theme tokens, `Bento` and `Panel` for signed-in screens, saffron for the next action only, plain words on buttons.

## Reading order

1. [README.md](README.md)
2. [docs/IMPLEMENTATION-STATUS.md](docs/IMPLEMENTATION-STATUS.md)
3. [docs/SYSTEM-ARCHITECTURE.md](docs/SYSTEM-ARCHITECTURE.md) and [docs/MULTITENANCY.md](docs/MULTITENANCY.md)
4. [docs/PRODUCT-REQUIREMENTS.md](docs/PRODUCT-REQUIREMENTS.md) and [docs/PRODUCT-ROADMAP.md](docs/PRODUCT-ROADMAP.md)
5. [docs/SAAS-AUDIT.md](docs/SAAS-AUDIT.md) for open findings
6. The topic you work on. The README lists every document.

The numbered files `docs/01` to `docs/09` and the [CanteenOS playbook](docs/canteenos-playbook/README.md) are research from before the product. Use them for background and sources, not for what the app does. The playbook's prices are not DineLoop prices.

## Glossary

| Term | Meaning |
|---|---|
| QR ordering / scan-and-order | Diner scans a table QR, opens a web menu (no app), places an order tied to that table |
| KDS | Kitchen display system: screen/tablet in the kitchen showing live orders by station |
| KOT | Kitchen order ticket, the printed slip many Indian kitchens still use |
| Captain / captain app | Indian term for the head waiter and the waiter ordering app |
| Aggregator | Zomato, Swiggy (and ONDC buyer apps) that list restaurants and charge commission |
| Direct ordering | Restaurant's own ordering link/site; no marketplace commission |
| AOV | Average order value per bill |
| Table turnover | Number of seatings per table per service |
| Opt-in | Explicit, recorded consent from a diner to receive WhatsApp marketing (DPDP + Meta policy) |
| Data Principal / Data Fiduciary | DPDP Act terms: the diner / the restaurant (DineLoop is the Data Processor) |
| WABA | WhatsApp Business Account via the Cloud API |
| Utility vs marketing message | Meta template categories; utility (bill, order status) is far cheaper than marketing |
| ARPU | Average revenue per paying outlet per month |
| Win-back | Campaign to diners who have not visited in N days |

## Decisions made

| # | Decision | Reason |
|---|---|---|
| D1 | Web-based diner flow (PWA), no diner app download | Download kills conversion at the table; all serious QR players work this way |
| D2 | Integrate with existing POS before replacing it | Owners already paid Petpooja for the year; replacement is a slow, risky sale |
| D3 | GST bill in every plan (first planned for Growth only) | ~Half of small cafes still bill on paper or Excel (estimate); gives a POS-lite path |
| D4 | No commission on dine-in or direct orders | Our whole pitch is "escape commission"; revenue comes from subscription |
| D5 | Phone number is optional, with a notice and two unticked consents. Never needed to see the menu or order. A code to prove the number waits for a message provider. | Forced capture angers diners and breaks consent rules; offer value (bill on WhatsApp, game, points) instead |
| D6 | Idea, not built and not on the price page: WhatsApp billed at cost plus margin, credits prepaid | Meta rates change (marketing rose to ~₹0.86 in 2026); prepaid avoids bad debt |
| D7 | Founder-led field sales in one city cluster first | Restaurant owners buy on trust and demos, not ads |
| D8 | Product name DineLoop kept for the suite | No established brand found in restaurant software; "TableTap" is crowded (see open questions) |
| D9 | TableTap codebase is the ordering/KDS/pay module of DineLoop | M0 already covers ~60% of the P0 ordering flow with tested domain logic; rewriting wastes 3–4 weeks |
| D10 | Follow TableTap PLAN.md for data model, state machine, multi-tenancy (RLS), SSE and payment rules | Sound design; extend it with CRM, consent and campaign tables rather than fork it |
| D11 | DineLoop is the main product repo; CanteenOS playbook is imported as docs, not a second product brand | User asked to compare the repos, add the playbook docs here, and work in DineLoop |
| D12 | Cafeteria mode copies GoKhana’s institution + subsidy + multi-outlet job, not its managed-services cost base | GoKhana FY25 revenue ₹84.8 crore with a ₹4.7 crore loss; labour-heavy ops are a later choice |
| D13 | Cafeteria default commission is 0%; institution SaaS bands stay hypotheses until a design partner | Playbook vendor-fee philosophy; GoKhana does not publish a rate card |
| D14 | One database for all businesses. Each request runs in a tenant scope, and Postgres row-level security backs it up. | A forgotten filter must not leak another business's data. See [docs/MULTITENANCY.md](docs/MULTITENANCY.md). |
| D15 | A guest's "I have paid" is a claim. Only staff who collect money can turn it into a payment. | Nobody checks the bank for us yet. The demo restaurant is the one exception and says "simulated". |
| D16 | When a plan ends, only the extras pause | A restaurant must be able to serve its guests. Nothing is deleted. |
| D17 | Migrations are run by a person. The deploy stops when the database is behind. | A failed migration must not take the site down by surprise. |

## Open questions

1. **Name check.** Searches on 2026-11-24 found no established restaurant-software brand called "DineLoop". Unrelated "Dine" apps exist. Before launch: check trademark class 9/42 on the IP India public search, the dineloop.com / dineloop.in domains and Play Store. Backup names if blocked: **TableLoop**, **ServeLoop**.
2. **Should the whole suite be branded TableTap instead of DineLoop?** Recommendation: **no. Keep DineLoop as the product and company-facing brand; keep "TableTap" as the internal codename of the ordering module (or rename the repo later).** Reasons:
   - Name conflicts. A search on 2026-11-24 found at least four "TableTap" restaurant-tech uses: Table Tap LLC, a US self-pour/tableside ordering company with its TableTender product ([Loyalty360](https://loyalty360.org/content-gallery/daily-news/table-tap-brings-customer-engagement-to-next-level-with-launch-of-tabletend)); a "TableTap" AI restaurant SaaS with QR ordering, KDS and POS on Product Hunt ([producthunt.com/products/tabletap-2](https://www.producthunt.com/products/tabletap-2)); a "TableTap - Restaurant" iPad management app ([App Store](https://apps.apple.com/us/app/-/id6747565023)); and a QR ordering web demo ([tabletapuq.onrender.com](https://tabletapuq.onrender.com/tabletap/)). That makes trademark, domain, SEO and app-store search hard, and blocks a global launch.
   - Scope. "TableTap" describes the at-table moment only. The money in DineLoop is the loop after the meal: CRM, WhatsApp win-back, loyalty, reviews, direct ordering. Cloud kitchens and delivery have no table.
   - Portfolio fit. CraftLayer names describe the business outcome (RepVault, StayBell). "Loop" signals repeat customers, which is the core pitch.
   - Cost of switching later is low while there are no customers.
   - Counter-argument: "TableTap" is easier to say and demo, and the repo already uses it. Mitigation: use "Tap to order" as a feature label inside DineLoop ("DineLoop Tap").
3. Which POS integration first: Petpooja (largest base, 100,000+ restaurants per [Entrackr](https://entrackr.com/news/petpooja-raises-155-mn-series-c-at-over-3x-valuation-premium-10512396)) or Posist? Petpooja has a partner API program; confirm terms.
4. Payment partner: Razorpay (2% standard platform fee on UPI) vs Cashfree/PhonePe PG with negotiated UPI rate. Need a split-settlement rate under 1% for UPI to keep diner payments attractive.
5. Do bars need age-gated menus or state excise rules for displaying liquor prices online? Check per state before selling to bars.
6. Will Meta's charge on service messages from 1 October 2026 change the cost of order-status updates? Recheck the rate card each quarter.
7. Self-service sign-up is built. Is it enough without a visit, or does every pilot need one?
8. Hardware bundle: sell Android KDS tablets and thermal printers at cost, or partner with a distributor?

## Rules for agents editing these docs

- Describe what the code does today. Plans go in the roadmap and are marked as plans.
- Plain English, short sentences. No invented numbers, customers or quotes.
- Cite a market number with its URL and access date, or mark it **(estimate)**.
- When you change a screen, change [docs/USER-GUIDE.md](docs/USER-GUIDE.md), [docs/STAFF-HANDBOOK.md](docs/STAFF-HANDBOOK.md), [docs/PITCH.md](docs/PITCH.md) and [docs/IMPLEMENTATION-STATUS.md](docs/IMPLEMENTATION-STATUS.md) if they name it.
- A status changes only with evidence: a test, a screen or a check on the live site.
- Any change that touches guests' phone numbers keeps the notice, the two separate consents and the way out.
- Portfolio conventions: [CONVENTIONS.md](https://github.com/craftLayer-studio/craftlayer-products/blob/main/CONVENTIONS.md).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
