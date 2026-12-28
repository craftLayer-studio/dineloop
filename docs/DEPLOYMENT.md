# Deployment

How DineLoop gets from a laptop to https://dineloop.craftlayer.store, and how to go back. For a problem that is happening now, start with [RUNBOOK.md](RUNBOOK.md).

## Environments

| | Local | Preview | Staging | Production |
|---|---|---|---|---|
| Address | http://localhost:3101 | Wrangler prints a local address | https://dineloop-staging.campusloop.workers.dev | https://dineloop.craftlayer.store |
| Started by | `pnpm dev` | `pnpm cf:preview` | Push to the `staging` branch | Push to `main` |
| Runs on | Next.js on Node | The built Worker on your machine | Worker `dineloop-staging` | Worker `dineloop` |
| Database | PGlite in `.data/pglite` when `DATABASE_URL` is empty | Postgres at the `localConnectionString` in `wrangler.jsonc` | Neon branch `staging` | Neon branch `production` |
| Sign-in service | None by default, so email sign-in does not work until you set one | As configured | Neon Auth of the `staging` branch | Neon Auth of the `production` branch |
| Secrets | `.env.local` | `.env.local` or `.dev.vars` | Secrets of the staging Worker | Secrets of the production Worker |

There is no hosted preview for a pull request. A pull request only runs the checks in [`ci.yml`](../.github/workflows/ci.yml).

Staging and production share one Cloudflare account and one Neon project (`old-salad-02387366`). Everything else is separate: Worker, Hyperdrive config, database branch, sign-in service, session secrets and address. The staging branch was copied from production on 2026-12-28, when production held only the made-up demo data. Do not copy production to staging again once real guests are in it.

> **Warning.** Outside Workers, the app applies pending migrations and seeds an empty database on its first query. If `.env.local` holds the production `DATABASE_URL`, then `pnpm dev` or `pnpm start` changes the production schema. Keep `DATABASE_URL` empty in `.env.local` unless you mean to do exactly that.

## What runs on a push

Push to `main` starts two workflows side by side.

- [`ci.yml`](../.github/workflows/ci.yml): install, typecheck, lint, test, build. It also runs on pull requests to `main`.
- [`deploy.yml`](../.github/workflows/deploy.yml): install, typecheck, lint, test, then the steps below. It repeats the checks itself, so a build that fails them is never uploaded.

| Step in `deploy.yml` | Why |
|---|---|
| Check Cloudflare credentials | Stops early when a repository secret is missing |
| Check that the database has the migrations of this build | Runs `scripts/check-migrations.mjs`. It reads `/api/health` of the running site and stops when the database has fewer migrations than `drizzle/meta/_journal.json` |
| Build for Cloudflare | `opennextjs-cloudflare build` |
| Add prebuilt pages to the static assets | Public pages are served as files and need no database |
| Deploy Worker | `wrangler deploy`, with the commit id as the message |
| Check the live site | Requests `/api/health`, `/`, `/pricing` and `/demo`. The run fails when one of them fails |

The last step runs after the new version is live. A red run there means the bad version is serving visitors, so roll back (below).

[`staging.yml`](../.github/workflows/staging.yml) does the same for the `staging` branch and the staging Worker. Deploy runs of one environment wait for each other and never overlap.

The deploy job never runs migrations. That is a separate step done by a person.

## Release order

Follow this order when a release contains a migration. Without a migration, only steps 1, 6 and 7 apply.

**1. Prove it on staging.** Migrate the staging branch first, then push the commit to `staging` and wait for a green run.

```bash
git push origin HEAD:refs/heads/staging
gh run list --branch staging --limit 3
```

**2. Make a restore point.** This is a copy of the production database as it is now. It is ready in seconds and shares storage until the two differ.

```bash
neon branches create --project-id old-salad-02387366 \
  --parent production --name "before-release-$(date -u +%Y%m%d-%H%M)" --no-compute --no-secrets
```

**3. Migrate production.** Quote both URLs: a Neon URL contains `&`. An unquoted one is cut short, and the command then runs against the local PGlite file instead.

```bash
DATABASE_URL="$PROD_POOLED_URL" DATABASE_URL_UNPOOLED="$PROD_DIRECT_URL" pnpm db:migrate
```

All pending migrations run in one transaction, so a failure leaves the schema as it was. The command prints `Migrations are up to date.` when it is done.

**4. Check the database.** Run this in the Neon SQL editor on the `production` branch.

```sql
select (select count(*) from drizzle.__drizzle_migrations) as migrations,
       (select count(*) from restaurants where organization_id is null) as outlets_without_business,
       (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity) as tables_without_rls;
```

Expect 7 migrations and 0 in the other two columns. The number of migrations grows with each new file in `drizzle/`.

**5. Check that Hyperdrive caching is off.** Sign-in and access checks need current rows. With caching on, a removed person can keep access for a while.

```bash
wrangler hyperdrive get 49347653d65d47a1863b245bfbe81ed0
wrangler hyperdrive update 49347653d65d47a1863b245bfbe81ed0 --caching-disabled true
```

On 2026-12-28 caching was still on for production and off for staging. Switch it off with the first release that has sign-in for real teams.

**6. Push.** `git push origin main`. Never force-push.

**7. Smoke test.** Wait for the green `Deploy` run. Then check by hand:

- `curl -s https://dineloop.craftlayer.store/api/health` answers `{"ok":true,"migrations":7}`.
- `/demo` opens a table, an order from the phone shows up in `/kitchen`, and the bill can be marked paid.
- `/auth/sign-in` opens and an account can sign in.

The first release with this check prints a warning instead of comparing, because the version that is live has no `/api/health` yet. Do step 4 with extra care that time.

**8. Keep the restore point** until the release has run for a few days, then delete that branch. See [BACKUP-RESTORE.md](BACKUP-RESTORE.md).

## Going back

**The code.** List the versions, then roll back. This does not touch the database.

```bash
wrangler deployments list
wrangler rollback VERSION_ID --message "why"
```

Add `--env staging` for staging. Afterwards revert the commit on `main`, or the next push brings the bad version back. A rollback has not been rehearsed on production.

**The database.** Migrations are written to be additive, so the previous version runs on the new schema and the database can stay as it is. Only restore the database when data was damaged, because a restore also drops every order made since. The steps are in [BACKUP-RESTORE.md](BACKUP-RESTORE.md).

### Migrations 0005 and 0006 and the version before them

`0005_tenancy.sql` adds 8 tables, 9 columns and some indexes. `0006_row_level_security.sql` gives each existing restaurant a business and switches on row-level security. Neither drops a table, a column or a row. A rehearsal on 2026-12-28 migrated a copy of the staging branch as it was before the migration. All 34 old tables kept their row counts, 3 rows were added (one business, one brand, one subscription), and the command took 12 seconds.

The version before them (commit `0d900d9`) keeps reading and writing on the new schema. It logs in as the owner of the tables, and row-level security does not apply to an owner. There is one serious exception.

> **Danger: the demo reset of the old version deletes every business.** Its "Reset demo" button runs `truncate table restaurants, otp_challenges, cafeteria_sites cascade`. Anyone can sign in to the demo as its owner and press it. On the new schema this also empties the team and invitation tables. The new version deletes only the demo rows.

What follows from that:

- Between step 3 and step 6, a reset on the old version leaves the demo restaurant without a business. The query in step 4 shows it as an outlet without a business. To repair it, sign in to the demo as owner on the new version and press "Reset demo".
- Once a real business has signed up, never roll back to `0d900d9` or older without the guard below. Prefer a fix that goes forward.

The guard makes Postgres refuse the old reset. The current version does not use `truncate`, so the guard does not affect it. This is a production database change, so it needs the owner's approval.

```sql
create function refuse_truncate() returns trigger language plpgsql as
$$ begin raise exception 'truncate is not allowed on %', tg_table_name; end $$;

create trigger restaurants_no_truncate before truncate on restaurants
  for each statement execute function refuse_truncate();
```

## Writing a migration

1. Change `src/server/db/schema.ts` and run `pnpm db:generate`. Read the SQL it wrote.
2. Only add. Remove a column in a later release, once no running version uses it.
3. A new table needs `enable row level security`, a policy and grants for `dineloop_app` in the same migration. Without them the app cannot see the table inside a tenant. `isolation.test.ts` fails when row-level security is missing on a table. See [MULTITENANCY.md](MULTITENANCY.md).
4. Run the tests, then migrate staging, then follow the release order.

## Manual deploy

Use this only when GitHub Actions is down. It needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in the shell. Set the same build variables as `deploy.yml`: see [ENVIRONMENT-VARIABLES.md](ENVIRONMENT-VARIABLES.md).

```bash
DATABASE_URL= pnpm typecheck && pnpm lint && pnpm test
pnpm exec opennextjs-cloudflare build
pnpm exec opennextjs-cloudflare populateCache remote
pnpm exec wrangler deploy --autoconfig=false
```

OpenNext copies `.env` files into the build. Move `.env.local` out of the folder first, so that no database URL ends up in the Worker.

## Related

[ENVIRONMENT-VARIABLES.md](ENVIRONMENT-VARIABLES.md), [MONITORING-OPERATIONS.md](MONITORING-OPERATIONS.md), [TESTING-STRATEGY.md](TESTING-STRATEGY.md), [SYSTEM-ARCHITECTURE.md](SYSTEM-ARCHITECTURE.md)
