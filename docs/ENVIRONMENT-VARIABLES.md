# Environment variables

Every variable the code, scripts and workflows read. Names only: no secret value belongs in this file, in git, in a log or in a chat. [`.env.example`](../.env.example) is the template for `.env.local`.

## The running app

| Variable | Secret | Read in | What it does | When it is missing |
|---|---|---|---|---|
| `APP_URL` | No | `src/server/app-url.ts`, `src/server/session.ts`, `src/middleware.ts`, `src/app/{layout,sitemap,robots}.ts(x)`, `src/app/demo/[table]/route.ts` | Public address for QR codes, invitation and reset links, search metadata, and the check that refuses writes from other sites. An address that starts with `http://` turns off the `Secure` flag on cookies | QR codes use the address of the request. Search metadata uses the production address |
| `SESSION_SECRET` | **Yes** | `src/server/store/auth.ts` | Signs the demo staff cookie and hashes demo sign-in codes. At least 16 characters | Production refuses to sign in. Development uses a fixed insecure value and logs a warning |
| `NEON_AUTH_BASE_URL` | No | `src/lib/auth/server.ts` | Address of the sign-in service of this database branch, including `/neondb/auth` | Production throws an error. Development uses an address that does not exist, so email sign-in fails |
| `NEON_AUTH_COOKIE_SECRET` | **Yes** | `src/lib/auth/server.ts` | Signs the cached email session cookie. At least 32 characters | Production throws an error. Development uses a fixed value |
| `DEMO_OTP` | No | `src/server/store/auth.ts` | Set to `off` to stop the one-tap demo sign-in | The demo sign-in is on |
| `DATABASE_URL` | **Yes** | `src/server/db/client.ts` | Pooled Postgres address. Not used on Workers | The app uses the PGlite file in `.data/pglite` |
| `DATABASE_URL_UNPOOLED` | **Yes** | `src/server/db/client.ts` | Direct address for migrations. Neon uses this name | Falls back to `DATABASE_URL_DIRECT`, then `DATABASE_URL` |
| `DATABASE_URL_DIRECT` | **Yes** | `src/server/db/client.ts` | The same thing under an older name | See above |
| `PGLITE_MEMORY` | No | `src/server/db/client.ts` | `1` uses an in-memory database that is gone when the process ends | Not used |
| `NODE_ENV`, `VITEST` | No | Several files | Set by Next.js and Vitest. Do not set them yourself | |
| `NEXT_PRIVATE_STANDALONE` | No | `next.config.ts` | Set by OpenNext. Keeps PGlite out of the Worker | |

> **Warning.** With `DATABASE_URL` set, `pnpm dev` reads and writes that database. It does not migrate or seed it. Do not run `pnpm dev` with the production address in `.env.local`.

`VITE_NEON_AUTH_URL` and `NEON_AUTH_JWKS_URL` are in `.env.example` because the Neon setup writes them. No code reads them.

## Worker bindings

Workers do not get a database address from a variable. [`wrangler.jsonc`](../wrangler.jsonc) binds them:

| Binding | Production | Staging |
|---|---|---|
| `HYPERDRIVE` | `49347653d65d47a1863b245bfbe81ed0` | `e6caea9b4f274938851e640f92baaac8` |
| `ASSETS` | Static files of the build | The same |
| `WORKER_SELF_REFERENCE` | `dineloop` | `dineloop-staging` |

The database password is stored inside the Hyperdrive config on Cloudflare. After a password change, update it there.

## Where each value is set

| Value | Local | Staging | Production |
|---|---|---|---|
| `APP_URL`, `NEON_AUTH_BASE_URL` | `.env.local` | `vars` under `env.staging` in `wrangler.jsonc`, and the build step of `staging.yml` | `vars` in `wrangler.jsonc`, and the build step of `deploy.yml` |
| `SESSION_SECRET`, `NEON_AUTH_COOKIE_SECRET` | `.env.local` | `wrangler secret put NAME --env staging` | `wrangler secret put NAME` |
| `DEMO_OTP` | `.env.local` | Not set | Not set |
| Database | `.env.local`, or empty for PGlite | Hyperdrive | Hyperdrive |

`wrangler secret list` shows the names and never the values. On 2026-12-28 both Workers had both secrets. The staging values were made separately and differ from production.

`APP_URL` and `NEON_AUTH_BASE_URL` stand in two places on purpose. The public pages are built once, so the build needs them. The Worker needs them again for each request. Change both together.

## GitHub Actions

| Name | Kind | Used by |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | Repository secret | `deploy.yml`, `staging.yml` |
| `CLOUDFLARE_ACCOUNT_ID` | Repository secret | `deploy.yml`, `staging.yml` |
| `NEXT_TELEMETRY_DISABLED` | Plain value in the workflow | All builds |
| `SESSION_SECRET`, `NEON_AUTH_COOKIE_SECRET` | Placeholders in the workflow | Build only. They are not the real secrets |
| `GITHUB_SHA` | Set by GitHub | The message of each deploy |

GitHub holds no database address. That is why a deploy cannot migrate.

## Scripts

| Variable | Script | What it does |
|---|---|---|
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | `scripts/shoot.py`, Wrangler | Screenshots through Cloudflare Browser Rendering, and deploys |
| `ONLY` | `scripts/shoot.py` | Names of the pages to shoot, separated by commas |
| `SESSION_FILE` | `scripts/shoot.py` | The file from `E2E_SESSION_FILE`. Adds the screens of a real business to the screenshots |
| `E2E_DATABASE_URL` | `scripts/e2e.mjs` | **Secret.** Database address of the site under test. Used only to read the email code of an invited person. Without it, that part is skipped |
| `E2E_SESSION_FILE` | `scripts/e2e.mjs` | A path where the script keeps the first owner's sign-in, for screenshots. Delete the file afterwards |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | `scripts/db.ts` | The database for `pnpm db:migrate`, `db:seed` and `db:reset` |
| `DINELOOP_MIGRATE` | `src/server/db/client.ts` | `scripts/db.ts` sets it to `1`. Only then may the app migrate or seed a real Postgres. Do not set it yourself |

Put a Neon URL in quotes. It contains `&`, and a shell cuts an unquoted one short.

## Making and changing a secret

```bash
openssl rand -base64 48 | tr -d '\n' | wrangler secret put SESSION_SECRET
```

- A new `SESSION_SECRET` signs out everyone who uses the demo and cancels open demo codes. Accounts are not affected.
- A new `NEON_AUTH_COOKIE_SECRET` makes the cached session cookies invalid. People may have to sign in again. This has not been tried.
- For a leaked database password or API token, follow [RUNBOOK.md](RUNBOOK.md#a-secret-leaked).
