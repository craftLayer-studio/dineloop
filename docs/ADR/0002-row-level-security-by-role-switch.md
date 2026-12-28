# 0002: Row-level security by switching the role

Date: 2026-12-28. Status: accepted.

## Context

All businesses share one database. Before this release only the filters in each query kept them apart. One forgotten filter would have shown one restaurant's guests to another.

Postgres can enforce the separation with row-level security. There is a catch: the login role that Neon gives us is allowed to skip it (`BYPASSRLS`). Connections also go through a pool, so a setting left on a connection could reach the next request.

## Decision

- Migration `0006` creates a role `dineloop_app` that cannot log in and cannot skip row-level security.
- Every tenant action runs in one transaction. Its first statement sets the current outlet, organization or campus and switches to `dineloop_app`. Both end with the transaction (`src/server/db/scope.ts`).
- Policies compare each row with the current tenant.
- Store functions get the scope from a wrapper in `src/server/store/index.ts`, so the person who writes a query does not have to remember it.
- The filters in the code stay. The database is the second wall.

## Consequences

- A query without a filter returns only the current tenant's rows. Tests prove it.
- The application role cannot change history tables or delete payments and orders.
- Each tenant action costs one more round trip and holds a connection for the length of its transaction.
- Work that starts before a tenant is known still uses the login role. That list is short, and a test guards it.
- A new table needs a policy and grants in its migration. A test fails if row-level security is off.
- Query caching in Hyperdrive must stay off, because access checks need the present rows.

## Other options

- **A second login for the app without `BYPASSRLS`.** Cleaner. It needs a second connection string and a second pool for the unscoped work. It can replace this later without changing the policies.
- **One schema or one database for each customer.** Stronger separation, but every migration must run once for each customer.
- **Filters only.** What we had. One mistake is enough.
