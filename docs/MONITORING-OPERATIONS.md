# Monitoring and operations

## What exists

| | Where | What it tells you |
|---|---|---|
| Health check | `GET /api/health` | `200 {"ok":true,"migrations":7}` when the database answers and has every migration of this build. `503 {"ok":false}` when it does not. With `migrations` in a 503, the database is behind the code |
| Error logs | Cloudflare dashboard, Workers, `dineloop`, Logs. Turned on by `observability` in `wrangler.jsonc` | Unexpected errors of the app and each request |
| Live logs | `wrangler tail dineloop --status error` | The same, while you watch |
| Deploy history | `wrangler deployments list`, and the `Deploy` runs on GitHub | Which commit is live and since when |
| Activity log | `/owner/activity` for owners and admins, table `audit_logs` | Who changed what in one business |
| Database load | Neon console, Monitoring | Connections, CPU, storage |

The smoke test at the end of each deploy requests `/api/health`, `/`, `/pricing` and `/demo` once. After that nothing checks the site until the next deploy.

## What does not exist yet

- No uptime check runs on a schedule.
- No alert goes to anyone when the site is down or errors rise.
- No error tracker groups errors or counts who was affected.
- No dashboard shows orders per minute, failed payments or slow pages.
- No on-call person or promised response time.

A restaurant would notice an outage before you do. Fix this before the first real service. The smallest useful step is an uptime service that requests `https://dineloop.craftlayer.store/api/health` every minute, expects status 200 and the text `"ok":true`, and sends a message to a phone. Cloudflare can also send notifications about Workers errors. Both need an account decision by the owner.

## Reading the logs

The app writes to the log only when something unexpected happens. A refusal such as "Too many requests" is a normal answer and is not logged.

| Message | Meaning |
|---|---|
| `request failed` | An API route failed and the visitor saw "Something went wrong" |
| `health check failed` | The database did not answer, or lacks a migration |
| `demo page could not load its tables` | `/demo` could not reach the database |

A failed query is logged as its SQL text, the Postgres error code, the constraint and the table. The values are left out, because they can hold phone numbers, emails and table codes. `src/server/log.ts` does this. Use `logError` for new code and never `console.error` with a raw error.

Cloudflare's own request log contains the address of each request. Table, invitation and opt-out links are secrets in the address, so treat an exported log as confidential.

Useful Postgres codes: `42501` means a permission or a row-level security rule refused the query. `42P01` and `42703` mean a table or column is missing, so a migration was not run. `23505` is a duplicate.

## Regular work

Nothing here is automated.

| When | What |
|---|---|
| Each day with real restaurants | Open `/api/health`. Look at the errors of the last 24 hours. Check that no `Deploy` run is red |
| Each week | Look for payments that wait too long (query below). Look at storage and connections in Neon |
| Each month | Repeat the restore test in [BACKUP-RESTORE.md](BACKUP-RESTORE.md). Delete old restore points. Check who has access to Cloudflare, Neon and GitHub. Look for updates of dependencies |

Payments that guests reported and staff did not check for an hour:

```sql
select r.name, count(*) as waiting, min(p.created_at) as oldest
from payments p join restaurants r on r.id = p.restaurant_id
where p.status = 'pending' and p.created_at < now() - interval '1 hour'
group by r.name order by oldest;
```

## Limits that protect the service

The app counts requests in the `rate_limits` table, so all Worker instances share one count. A visitor over the limit gets status 429 and the seconds to wait. The numbers are in `src/server/rate-limit.ts`. The keys are hashed, so the table holds no address or phone number in readable form.

The limits count per visitor address. Guests on one restaurant Wi-Fi share an address, but most limits count per table as well.

## Related

[RUNBOOK.md](RUNBOOK.md), [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [DEPLOYMENT.md](DEPLOYMENT.md), [PRIVACY-SECURITY.md](PRIVACY-SECURITY.md)
