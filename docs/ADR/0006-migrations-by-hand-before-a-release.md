# 0006: Migrations are run by hand before a release

Date: 2026-12-28. Status: accepted.

## Context

A deploy to production starts when code reaches `main`. A database change could run in the same job, or apart from it. A wrong migration can destroy customer data, and a deploy job cannot judge that.

## Decision

- A person runs `pnpm db:migrate` against the database before the release, after a restore point has been made and after a try on staging.
- The Worker never migrates or seeds at run time.
- A migration must keep the running version working: it only adds things. Removing a column takes two releases.
- `GET /api/health` reports how many migrations the database has. It answers 503 when the build needs more.
- The deploy workflows call `scripts/check-migrations.mjs` first. If the live database lacks a migration, the deploy stops.

## Consequences

- The deploy job does not need a database password.
- Code that needs a new column cannot go live before the column exists.
- A release with a database change has a manual step that somebody must know. It is written down in [DEPLOYMENT.md](../DEPLOYMENT.md).
- The check asks the running site. If that version has no health check, the script only warns, and a person must check.
- The check counts migrations. It does not compare their content.
- There are no "down" migrations. Going back means restoring the database.

## Other options

- **Migrate in the deploy job.** Fewer steps. It puts the database owner's password in GitHub and runs without a person watching.
- **Migrate when the Worker starts.** Many instances start at once, and each would try.
