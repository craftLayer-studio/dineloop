# Backup and restore

## What there is

| | State |
|---|---|
| Point-in-time history | Neon keeps every change of the last 24 hours (`history_retention_seconds` is 86400, read on 2026-12-28). You can go back to any moment in that window |
| Restore points | Neon branches made by hand before a release that migrates. See [DEPLOYMENT.md](DEPLOYMENT.md#release-order) |
| Scheduled backups | **None.** Nothing copies the database once a day |
| Copies outside Neon | **None.** If the Neon project is deleted, the data is gone |
| Alert when a backup fails | None, because there is no backup job |

So a mistake that is found after more than 24 hours can only be repaired from a restore point, if there is one. Before the first paying restaurant, set a longer history window in the Neon project settings, and add a daily `pg_dump` to storage outside Neon. Both can cost money, so they are the owner's decision. `pg_dump` has not been tried against this database.

Sign-in accounts live in the `neon_auth` schema of the same database. A restore moves them back in time together with the restaurant data.

Not in the database, and so not in any restore: the code (GitHub), the Worker secrets, the Hyperdrive config, and the trusted domains and email settings of Neon Auth. New secrets can be made at any time. No data is encrypted with them.

## Before you restore

A restore of the whole database brings back everything as it was, for every business. All orders, payments and sign-ups after that moment disappear from the live database. For damage to one business, copy only the lost rows from a second branch instead (below).

1. Write down the time of the damage in UTC.
2. Stop writes if you can. Take the affected outlets back to draft, or roll the Worker back if a bad release caused it.
3. Ask the owner of the project. This is a production database change.

## Look at old data next to the live data

This changes nothing in production and is the right first step.

```bash
neon branches create --project-id old-salad-02387366 --parent production --name look-back --no-secrets
neon branches restore look-back "production@2026-12-28T13:29:30Z" --project-id old-salad-02387366
```

Open the `look-back` branch in the Neon SQL editor and compare. To repair one business, copy the missing rows from here by hand. Delete the branch when you are done. It holds real personal data.

## Restore production in place

```bash
neon branches restore production "^self@2026-12-28T13:29:30Z" \
  --preserve-under-name "production-before-restore" --project-id old-salad-02387366
```

`--preserve-under-name` keeps the damaged state as its own branch, so the restore can be undone. The connection address stays the same, so Hyperdrive and the Worker need no change.

Afterwards:

1. Run the checks of step 4 in [DEPLOYMENT.md](DEPLOYMENT.md#release-order). If the restored moment is before a migration, migrate again or the app will not work.
2. Open `/api/health`, sign in, open a table, and look at today's orders of one restaurant.
3. Tell every restaurant which orders and payments of the gap are missing. They still have the money. DineLoop only lost the record.

This command has not been run on production. The same command with a named source was tested on staging, see below.

## Traps

- Times must be in UTC and end in `Z`.
- The Neon CLI refuses a time that is later than the clock of your own computer: `Timestamp can not be in future`. On a computer whose clock is behind, use a log position instead of a time. `select pg_current_wal_lsn();` returns it, and `staging@0/0238F100` restores to it.
- `neon branches create` prints the database password unless you add `--no-secrets`.

## Restore test of 2026-12-28

Done on a temporary branch made from `staging`. Production was not touched. The script counted the rows of every table in the `public` schema in one read-only transaction.

| Step | Result | Time |
|---|---|---|
| Make a branch from staging | 42 tables and 417 rows, the same as staging in every table | 3 s |
| Restore it to 13:29:30 UTC, before migrations 0005 and 0006 | 5 migrations, 34 tables, 414 rows: the old schema was back | 2 s |
| First answer from the restored branch | | 17 s, including connection retries on the test computer |
| Run the two migrations again on it | 7 migrations, 42 tables, 417 rows. No old table changed its row count | 12 s |
| Restore it to the log position of staging at 14:25:45 UTC | Same counts as staging in all 42 tables | 2 s, first answer after 10 s |
| Delete the temporary branch | Only `staging` and `production` remain | |

What this test does not show: how long a restore takes with a lot of data, or that the app works against a restored branch. Only row counts were compared, not the content of each row.

Repeat the test after each migration, and at least once before the first paying restaurant.
