# Troubleshooting

Common problems and what to do. For an outage, go to [RUNBOOK.md](RUNBOOK.md).

## In a restaurant

| What people see | Why | What to do |
|---|---|---|
| "This restaurant is not taking orders here yet." | The outlet is a draft, or the business is suspended | Finish the steps on `/owner/setup` and open the outlet |
| "This QR code is not valid any more. Ask staff for help." | The table was removed or its code was replaced | Print the current code from `/owner/qr` |
| "This table visit has ended. Scan the QR code again." | The bill was paid or staff freed the table, and the phone still shows the old visit | Scan again. That starts a new visit |
| "An order is still waiting for staff to confirm it." | The bill cannot be made while an order is new | Confirm or cancel the order on `/staff` |
| "This bill is already being paid. Once it is settled, scan the code again to order more." | Someone ordered after a payment started | Settle the bill first |
| "The bill has changed. This share is now …" | Another phone changed the tip or the split | Check the new amount and tap again |
| "A guest says they paid. Confirm or refuse that payment first." | Staff want to free a table while a payment waits | Look at the bank app, then confirm or refuse |
| "Serve or cancel the open orders of this table first." | Same, with an open order | Finish the order |
| "Your role cannot do that." | The role lacks the permission | An owner or admin changes the role on `/owner/team` |
| A new member cannot use an invitation | The email differs, the link is older than 7 days, or a newer link replaced it | Sign in with the invited email, or send a new invitation |
| "… is not part of your current plan. Open Plan to change it." | The trial ended or the plan does not include it | See [SUBSCRIPTION-BILLING.md](SUBSCRIPTION-BILLING.md) |
| "Your plan covers one outlet. Pro covers more than one." | Adding a second outlet without Pro | Ask for Pro on `/owner/plan` |
| "WhatsApp is not connected yet, so nothing was sent." | Campaigns do not work at real outlets | See [WHATSAPP-INTEGRATION.md](WHATSAPP-INTEGRATION.md) |
| "Too many requests. Try again in … s." | The limit per address and minute | Wait. If guests hit this often, look at `LIMITS` in `src/server/rate-limit.ts` |
| "The shared demo keeps this as it is." | The demo does not allow changes to the team, UPI ID, review link or codes | Create a business of your own |

## Signing in

| Problem | Why | What to do |
|---|---|---|
| Phone sign-in shows no code | The number is not one of the four demo numbers, or `DEMO_OTP` is `off` | Phone sign-in is for the demo only. Teams use email at `/auth/sign-in` |
| The wrong restaurant opens after sign-in | A demo sign-in is still active in the browser | Sign out. The email sign-in form also ends a demo session |
| No reset or code mail | It comes from Neon's shared sender | Look in spam. Check the address in the Neon console |
| Sign-in fails only on a new address | The address is not a trusted domain of Neon Auth | `neon neon-auth domain add https://… --project-id old-salad-02387366 --branch …` |
| Writes fail with "This request came from another website, so it was refused." | The page runs on another address than `APP_URL` | Set `APP_URL` to the address people use |

## On your computer

| Problem | Why | What to do |
|---|---|---|
| `pnpm db:migrate` says it is done, but Neon did not change | The URL was not in quotes. A shell cuts it at `&`, `DATABASE_URL` stays empty, and the local file was migrated | Quote the URL |
| The dev server and a script block each other | A PGlite file can be opened by one process only | Stop the dev server first |
| `pnpm dev` shows live data | `.env.local` holds a real `DATABASE_URL` | Empty it. With it set, `pnpm dev` also migrates that database |
| `[auth] SESSION_SECRET is not set` in the log | A fixed development secret is used | Fine on your computer. Production refuses to work without one |
| `pnpm` does not start | pnpm needs a newer Node.js or system library than the computer has | Call the tools directly: `./node_modules/.bin/vitest run` |
| `next build` is very slow | The fast native compiler cannot load on old Linux, so the slow one is used | Let CI build |
| Type errors about `RouteContext` after adding a route | The route types are out of date | `pnpm exec next typegen` |
| `Timestamp can not be in future` from the Neon CLI | The clock of your computer is behind | Fix the clock, or use a log position. See [BACKUP-RESTORE.md](BACKUP-RESTORE.md#traps) |
| Connections to Neon time out now and then | The network tries IPv6 first and it does not work | `NODE_OPTIONS="--dns-result-order=ipv4first --no-network-family-autoselection"` |

## Deploys

| Problem | Why | What to do |
|---|---|---|
| "The database has N migrations and this build needs M." | The new code needs a migration that was not run | Follow the [release order](DEPLOYMENT.md#release-order). Nothing was deployed |
| "The running version has no health check yet." | Only the first release that has `/api/health` | Check the migrations by hand |
| `populateCache` complains about the Hyperdrive local connection | The environment in `wrangler.jsonc` has no `localConnectionString` | Add the placeholder that both environments have now. It is not a real password |
| The live check fails after the upload | The new version is live and broken | [Roll back](RUNBOOK.md#a-bad-release) |
| The site shows the old page | The browser kept it, or the run is not finished | Look at the `Deploy` run, then reload without cache |

## Data that looks wrong

- **Today's sales look too low.** Only confirmed payments count. Look for claims that wait on `/staff`.
- **The day starts at the wrong time.** Days run from midnight to midnight in India (IST), wherever the browser is.
- **A person still has access after you removed them.** Check that Hyperdrive caching is off: [DEPLOYMENT.md](DEPLOYMENT.md#release-order), step 5.
- **The demo has no plan, or loyalty is locked there.** Its restaurant lost its business because an old version reset it. Reset the demo once on the current version.
- **Numbers of the report and the bill differ by a paisa.** They should not. All amounts are whole paise. Please report it with the bill.
