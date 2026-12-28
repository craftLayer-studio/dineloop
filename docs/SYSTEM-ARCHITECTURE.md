# System architecture

DineLoop is one Next.js application. It runs on a Cloudflare Worker and stores its data in one Neon Postgres database. There is no second service, no queue and no scheduled job.

## The parts

```mermaid
flowchart LR
  guest["Guest phone<br/>/t/token, /c/token"]
  staff["Staff and owner<br/>browser"]
  worker["Cloudflare Worker<br/>Next.js through OpenNext"]
  assets["Static assets<br/>public pages, scripts, images"]
  hyper["Hyperdrive<br/>connection pool"]
  db[("Neon Postgres<br/>Singapore")]
  auth["Neon Auth<br/>email accounts"]

  guest --> worker
  staff --> worker
  worker --> assets
  worker --> hyper --> db
  worker --> auth
```

| Part | What it does | Version or place |
| --- | --- | --- |
| Next.js App Router, React | Pages and API routes | Next 16.5, React 19.3 |
| Astryx UI | Components and theme | 0.7 |
| OpenNext for Cloudflare | Turns the Next.js build into a Worker | 1.21 |
| Cloudflare Worker | Runs the app, placed next to the database | `placement.region: aws:ap-southeast-1` |
| Cloudflare Hyperdrive | Keeps database connections open between requests | Query caching must be off |
| Neon Postgres | All product data | Singapore |
| Neon Auth (managed Better Auth) | Email accounts, passwords, email codes | One per database branch |
| Drizzle ORM, `pg` | Queries and migrations | 0.45, 8.23 |
| PGlite | Postgres inside the process, for local work and tests | 0.6, not in the Worker bundle |

Not connected: a payment gateway, a WhatsApp or SMS provider, a file store, and a mail service of our own. Neon Auth sends the sign-in emails.

## Layers in the code

A layer may use the ones below it and never the ones above.

| Layer | Folder | Rule |
| --- | --- | --- |
| Screens | `src/components`, `src/app/**/page.tsx` | Show data and send requests. They decide nothing about access or money. |
| API routes | `src/app/api/**/route.ts` | Read the body, check the permission, call one store function. |
| Server helpers | `src/server/*.ts` | Sessions, body parsing, rate limits, logging, the message adapter. |
| Store | `src/server/store/*.ts` | The use cases, written on Postgres. `index.ts` opens the tenant scope around each one. |
| Database | `src/server/db/*.ts`, `drizzle/` | Connection, schema, tenant scope, migrations. |
| Domain | `src/domain/*.ts` | Pure rules: bills, orders, roles, plans, coupons, subsidies. No database and no network. |

Store modules:

| Module | Job |
| --- | --- |
| `organizations` | Businesses, outlets, team, invitations, plan |
| `auth` | Demo sign-in codes and staff sessions |
| `audit` | Activity log |
| `admin` | Tables, menu, menu import, settings |
| `table-service` | Visits, orders, bills, payments, reviews, floor and owner views |
| `growth` | Guest side of customers, consent, stamps, coupons and the wheel |
| `crm` | Owner side of customers, campaigns, alerts and loyalty |
| `cafeteria` | Campus counters, orders, subsidies and the institution report |
| `reports` | Sales report and daily takings |
| `repo` | Turns rows into domain objects and back |

## What happens to a request

A staff member marks an order as ready:

1. `src/middleware.ts` refuses the request if it was sent by another website.
2. The route calls `requireStaff("floor:view", "kitchen:view")`. This reads the cookie, then reads the person's role and outlet from the database.
3. The route checks that the role may set this status.
4. The store function opens a transaction for the person's outlet. From here the database itself hides every other outlet. See [MULTITENANCY.md](MULTITENANCY.md).
5. The domain function checks that the order can move to this status. The store saves the order and a status event.
6. The route answers with JSON and `Cache-Control: no-store`.

A guest request is the same, except that the table code in the address decides the outlet. There is no guest account and no guest cookie.

`asStaff` and `asOrganization` in `src/server/session.ts` join steps 2 and 4 and also write the activity log row in the same transaction. If the change fails, the log row is not written.

## Main flows

**Dine-in order.** Placed, confirmed by floor staff, cooking, ready, served. It can be cancelled until it is ready. Each dish has its own kitchen status, so two stations can work on one order.

**Bill.** The server works out the bill from the stored order lines: subtotal, coupon, GST, tip and equal shares. The browser never sends a price that is trusted.

**Payment.** At a real outlet the guest pays the restaurant directly. The guest's tap creates a claim, and staff confirm it when the money has arrived. See [PAYMENT-ARCHITECTURE.md](PAYMENT-ARCHITECTURE.md).

**After payment.** The visit closes when every share is paid. If the guest gave a phone number and agreed, a stamp is added. The guest can rate the visit and spin the wheel once.

**Campus order.** Placed, accepted, preparing, ready, collected. The subsidy is written to a ledger at once. A cancelled order writes a reversing row.

**Messages.** `src/server/messaging.ts` writes a row to `outbox` with the status `simulated_sent`. It makes no network call. See [WHATSAPP-INTEGRATION.md](WHATSAPP-INTEGRATION.md).

## Live screens

Screens ask the server again on a timer. There are no WebSockets and no server-sent events. The guest, floor, kitchen and counter screens ask every 2.5 seconds, the owner dashboard every 5 seconds, and slower screens every 10 or 15 seconds. The timer pauses while the tab is hidden. See [ADR 0007](ADR/0007-polling.md).

## Pages

- **Built once and served as files:** the home page, features, solutions, pricing, security, contact, privacy, terms, refunds and the "forgot password" page. See [ADR 0005](ADR/0005-prebuilt-public-pages.md).
- **Built for each request:** guest pages, staff pages, owner pages, account pages and `/demo`.

## Database connections

`src/server/db/client.ts` picks one of four modes:

| Mode | When | Migrations |
| --- | --- | --- |
| Workers | In the Cloudflare runtime. A new small pool for each request, through Hyperdrive. | Never at run time. They are run by hand before a release. |
| Postgres | `DATABASE_URL` is set. | On first use. An empty database gets the demo data. |
| Memory | Tests. A fresh PGlite. | On first use. |
| File | Local work without `DATABASE_URL`. PGlite in `.data/pglite`. | On first use. An empty database gets the demo data. |

Setting `DATABASE_URL` on your own machine applies any missing migration to that database as soon as the app starts. Do not point it at production by accident.

## Environments

| Environment | Worker | Database | Sign-in service |
| --- | --- | --- | --- |
| Production | `dineloop` | Main Neon branch | Its own |
| Staging | `dineloop-staging` | `staging` Neon branch | Its own |
| Local | none (`pnpm dev`) | PGlite file or your own Postgres | Set by `NEON_AUTH_BASE_URL` |

Deploy steps are in [DEPLOYMENT.md](DEPLOYMENT.md). Settings are in [ENVIRONMENT-VARIABLES.md](ENVIRONMENT-VARIABLES.md).

## Known limits

- One database in one region. If it is down, the app is down. The prebuilt public pages do not need the database.
- Each open live screen sends a request every few seconds. The load grows with the number of open screens.
- The campus queue and the owner dashboard read all history of their outlet. They get slower as history grows.
- There is no background worker. Nothing runs unless a person opens a screen, so there are no scheduled messages and no automatic clean-up of old data.
- The app needs a connection. An order cannot be placed offline.

## Related documents

[DATABASE-DESIGN.md](DATABASE-DESIGN.md), [API-REFERENCE.md](API-REFERENCE.md), [AUTHENTICATION-AUTHORIZATION.md](AUTHENTICATION-AUTHORIZATION.md), [MONITORING-OPERATIONS.md](MONITORING-OPERATIONS.md), [ADR/README.md](ADR/README.md)
