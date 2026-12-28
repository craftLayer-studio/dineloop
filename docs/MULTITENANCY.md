# Multitenancy

Many businesses share one application and one database. This page explains how one business is kept apart from another.

## The tenants

| Level | Table | Meaning |
| --- | --- | --- |
| Organization | `organizations` | The paying business. It has a team, one plan and one or more outlets. |
| Brand | `brands` | A name that groups outlets. One is made with the business. No screen manages brands. |
| Outlet | `restaurants` | One place where guests order. The table kept its first name because every row already pointed at `restaurant_id`. |
| Campus | `cafeteria_sites` | A canteen site with several counters. It belongs to an organization. |

Service data (orders, bills, customers) belongs to an **outlet**. Business data (team, plan, activity log) belongs to the **organization**. Canteen data belongs to the **campus**.

A customer record belongs to one outlet. The same phone number at two outlets is two separate records, even inside one organization.

## How a request gets its tenant

The browser never decides the tenant. It can only point at something, and the server checks it.

| Who | What the browser sends | How the server decides |
| --- | --- | --- |
| Guest at a table | The code in the address, `/t/[token]` | The token is looked up, and its table names the outlet. |
| Guest at a counter | The code in the address, `/c/[token]` | The token is looked up, and its counter names the campus. |
| Team member | The `dl_workspace` cookie, which holds an outlet id | `memberStaff` looks for a membership of this account that covers this outlet, on every request. |
| Demo visitor | The signed `tt_staff` cookie | The staff row names the outlet. |

Changing the workspace cookie by hand gives nothing. Without a membership the request is treated as signed out.

If someone asks for a record of another tenant by its id, the answer is 404, the same as for an id that does not exist.

## Two walls

### Wall 1: the code

Every query in the store filters by its outlet, organization or campus. Every store function that touches tenant data is exported through a wrapper in `src/server/store/index.ts`:

| Wrapper | First argument | Scope |
| --- | --- | --- |
| `outlet` | outlet id | That outlet |
| `organization` | organization id | That organization |
| `atTable` | table id | The outlet of the table |
| `campus` | none | The campus opened by the route, otherwise the demo campus |
| `atCounter` | counter token | The campus of the counter |

### Wall 2: the database

The wrapper calls `withTenant`, which opens one transaction and runs one statement (`src/server/db/scope.ts`):

- It sets `app.restaurant_id`, `app.organization_id` and `app.site_id`.
- It switches to the database role `dineloop_app`.

All four settings last only for that transaction. A pooled connection cannot carry one tenant into the next request.

Row-level security applies to `dineloop_app`. Each table has a policy named `tenant_rows`. A query without a filter returns only the rows of the current tenant. A write with another tenant's id is refused.

```mermaid
sequenceDiagram
  participant R as API route
  participant S as Store wrapper
  participant D as Postgres
  R->>S: setOrderStatus(outlet, order)
  S->>D: begin
  S->>D: set app.* and role = dineloop_app
  S->>D: update orders ... (policy: restaurant_id = current outlet)
  D-->>S: only rows of this outlet
  S->>D: commit (settings and role end here)
  S-->>R: result
```

Opening a second tenant inside an open one throws an error. It is always a mistake in the code.

## Policies

Set in `drizzle/0006_row_level_security.sql`.

| Rows | Rule |
| --- | --- |
| Tables with `restaurant_id` (20 tables) | Must equal the current outlet |
| Tables with `organization_id`: `brands`, `organization_members`, `invitations`, `subscriptions`, `audit_logs` | Must equal the current organization |
| Tables with `site_id`: `cafeteria_outlets`, `cafeteria_menu_items`, `entitlement_groups`, `cafeteria_members`, `cafeteria_orders`, `subsidy_ledger` | Must equal the current campus |
| `item_allergens`, `order_items`, `order_status_events`, `bill_shares`, `cafeteria_order_items` | The parent row must be visible |
| `organizations`, `cafeteria_sites` | Only the current one |
| `restaurants` | In an outlet scope only that outlet. In an organization scope every outlet of the organization. |
| `app_users` | Read only, and only people who are members of the current organization |
| `otp_challenges`, `rate_limits` | No policy and no grant. `dineloop_app` cannot touch them. |

An outlet scope also names its organization, so an outlet action can read the plan and write the activity log.

### What the application role may not do

- It cannot update or delete `audit_logs`, `consent_records`, `loyalty_ledger`, `order_status_events` or `subsidy_ledger`. History can only grow.
- It cannot delete `payments`, `orders`, `customers` or `subscriptions`.
- It cannot create an organization or a campus, and it cannot change `app_users`.

Foreign keys with `cascade` run with the rights of the table owner, so these limits do not stop a cascade.

## Code that runs outside a tenant

The login role of the database can see every row. Only work that comes before a tenant is known, or creates one, may use it (`rootDb`):

- Finding a table, counter, invitation or opt-out link by its token.
- Checking a session or a membership, and listing a person's workspaces.
- Creating a business, accepting an invitation, and resetting the demo.
- Rate limits, the health check and the seed script.

`src/server/store/isolation.test.ts` lists every store export that has no wrapper, each with its reason. A new export without a wrapper fails the test until it is added to the list.

## What the tests check

The isolation tests run against a real Postgres engine (PGlite) with two businesses:

- A query without any filter sees only the current tenant.
- A write to another tenant's row changes nothing or is refused.
- Append-only tables refuse updates and deletes.
- Every public table has row-level security on.

## Access levels inside one business

A team member has one role in the organization. The membership can name one outlet, or none for all outlets. Someone limited to one outlet cannot manage the team, outlets or plan, or read the activity log, whatever their role is. See [AUTHENTICATION-AUTHORIZATION.md](AUTHENTICATION-AUTHORIZATION.md).

## Suspending a business

`organizations.status` can be `suspended`. Guests then cannot order and the team is refused. No screen sets it. It is a change in the database by the operator: see [PLATFORM-ADMIN-GUIDE.md](PLATFORM-ADMIN-GUIDE.md).

## The demo is a tenant like any other

Juniper Kitchen and North Campus Canteen are marked `is_demo`. They follow the same rules, with extra limits because everybody shares them. `refuseInDemo` stops changes to the team, outlets, payment details and table codes.

## Adding a table

1. Give it `restaurant_id`, `organization_id` or `site_id`, or a parent that has one.
2. In the same migration, enable row-level security, create a `tenant_rows` policy and grant rights to `dineloop_app`. Nothing is granted by default.
3. Export its store functions through a wrapper.
4. Run the isolation tests. They fail if row-level security is off on any public table. They cannot tell whether your policy is the right one, so add a test for it.

## Limits

- All tenants share one database, one region and one connection pool. A very busy tenant can slow the others.
- There is no separate database, separate region or own encryption key for one customer.
- There is no self-service export or deletion of a whole organization.
- A campus cannot be created in the app. The only one comes from the seed script.

## Related documents

[ADR 0002](ADR/0002-row-level-security-by-role-switch.md), [DATABASE-DESIGN.md](DATABASE-DESIGN.md), [PRIVACY-SECURITY.md](PRIVACY-SECURITY.md)
