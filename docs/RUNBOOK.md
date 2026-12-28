# Production runbook

What to do when something goes wrong at https://dineloop.craftlayer.store. Each part starts with the first thing to do.

You need: access to the Cloudflare account (Worker `dineloop`), the Neon project `old-salad-02387366`, and the GitHub repository. On a new computer, sign in with `wrangler login`, `neon auth` and `gh auth login`.

Changes to the production database, and a restore, need the owner's approval. Write down the time in UTC of everything you do.

| Problem | Go to |
|---|---|
| The site does not open | [The site is down](#the-site-is-down) |
| Pages open but ordering fails, `/api/health` is 503 | [The database is down](#the-database-is-down) |
| It broke after a deploy | [A bad release](#a-bad-release) |
| A key, password or token became public | [A secret leaked](#a-secret-leaked) |
| Staff confirmed money that never came | [A payment was confirmed by mistake](#a-payment-was-confirmed-by-mistake) |
| An owner cannot sign in | [An owner is locked out](#an-owner-is-locked-out) |
| A guest asks about their data | [A guest asks for their data](#a-guest-asks-for-their-data-or-wants-it-deleted) |

**What to tell a restaurant during an outage:** take orders on paper and take payments directly, as usual. DineLoop never holds the money, so nothing is stuck. Enter nothing twice when it is back.

## The site is down

```bash
curl -sS -m 20 -o /dev/null -w "%{http_code} %{time_total}s\n" https://dineloop.craftlayer.store/
curl -sS -m 20 https://dineloop.craftlayer.store/api/health
wrangler deployments list
```

| What you see | Likely cause | Do this |
|---|---|---|
| `/` fails and there was a deploy in the last hour | The release | [A bad release](#a-bad-release) |
| `/` works and `/api/health` is 503 | The database, or a missing migration | [The database is down](#the-database-is-down) |
| `/` fails with a Cloudflare error page and no deploy | Cloudflare or the domain | Look at https://www.cloudflarestatus.com and the domain in the Cloudflare dashboard |
| Everything works for you | The network of the restaurant | Ask them to try mobile data |

The public pages are files and need no database. So `/` can look fine while no restaurant can work. Always check `/api/health` as well.

For the cause, watch the log while someone tries again: `wrangler tail dineloop --status error`. Add `--search "request failed"` to see only errors of the app.

## The database is down

1. Read the answer of `/api/health`.
   - `{"ok":false,"migrations":N}`: the database works but lacks a migration. Someone deployed before migrating. Follow steps 2 to 4 of the [release order](DEPLOYMENT.md#release-order), or roll the code back.
   - `{"ok":false}`: the app cannot reach the database.
2. Open the Neon console and the `production` branch. Look at https://neonstatus.com as well. Check that the compute is running and that no limit of the plan was reached.
3. Run `select 1;` in the Neon SQL editor.
   - It works: the fault is between the Worker and Neon. Run `wrangler hyperdrive get 49347653d65d47a1863b245bfbe81ed0`. If the database password was changed, update Hyperdrive with the new address.
   - It fails: this is Neon's side. Wait or contact Neon support.
4. When it is back, open `/api/health`, then a table in `/demo`.

Orders placed during the outage were not stored. The guest saw an error. Staff should ask the tables again.

If data is wrong or missing, do not restore at once. Look at old data on a separate branch first: [BACKUP-RESTORE.md](BACKUP-RESTORE.md#look-at-old-data-next-to-the-live-data).

## A bad release

Roll back first, and find the cause later.

```bash
wrangler deployments list
wrangler rollback VERSION_ID --message "short reason"
curl -s https://dineloop.craftlayer.store/api/health
```

- The database stays as it is. Migrations only add, so the previous version works with it.
- **Before a rollback to commit `0d900d9` or older, check that migration `0007_keep_businesses` is applied.** Without it, the demo reset of those versions deletes every business. See [DEPLOYMENT.md](DEPLOYMENT.md#migrations-0005-to-0007-and-the-version-before-them). Those versions also have no `/api/health`.
- Then run `git revert` for the commit and push it, or the next push brings the fault back.
- If the workflow failed before "Deploy Worker", nothing changed for visitors, and there is nothing to roll back.

## A secret leaked

Replace it first. Removing it from a file or a chat does not help, because it may have been copied.

| Secret | Replace it | What happens |
|---|---|---|
| Database password | Neon console: reset the password of the role on that branch. Then at once `wrangler hyperdrive update 49347653d65d47a1863b245bfbe81ed0 --connection-string "$NEW_DIRECT_URL"`. Then `.env.local` on each computer | The app cannot reach the database between the two steps. Do it when restaurants are closed, unless the leak is being used |
| `SESSION_SECRET` | `openssl rand -base64 48 \| tr -d '\n' \| wrangler secret put SESSION_SECRET` | Everyone in the demo is signed out |
| `NEON_AUTH_COOKIE_SECRET` | The same with that name | People may have to sign in again |
| `CLOUDFLARE_API_TOKEN` | Make a new token in the Cloudflare dashboard, set it with `gh secret set CLOUDFLARE_API_TOKEN`, delete the old one | Deploys fail in between |
| Code of a table | The outlet's team replaces it under `/owner/qr` | The old print stops working |
| Invitation link | An owner or admin cancels it under `/owner/team` | It works only for the invited email anyway |

Afterwards:

1. Check what was done with it: Cloudflare audit log, Neon operations, and `audit_logs` for strange rows.
2. If someone read personal data, India's data protection law can require a notice to the authority and to the people affected. Ask a lawyer the same day. [PRIVACY-SECURITY.md](PRIVACY-SECURITY.md) lists what is stored.
3. If the secret is in git history, treat it as public for ever. Do not rewrite the history of `main`.

## A payment was confirmed by mistake

The app has no undo. When a share of a split bill is still open, or the visit is closed, the record stays "paid" until someone corrects it in the database. No real money moves by this.

1. Ask the restaurant for the table, time and amount. Find the payment:

```sql
select p.id, t.label as table_label, p.amount_paise / 100.0 as rupees, p.method, p.gateway, p.confirmed_by, p.created_at
from payments p
join bill_shares bs on bs.id = p.bill_share_id
join bills b on b.id = bs.bill_id
join table_sessions v on v.id = b.session_id
join tables t on t.id = v.table_id
where p.restaurant_id = 'OUTLET_ID' and p.status = 'succeeded'
order by p.created_at desc
limit 20;
```

2. With the owner's approval, mark it as not received and leave a note:

```sql
begin;

update payments set status = 'failed'
where id = 'PAYMENT_ID' and restaurant_id = 'OUTLET_ID' and status = 'succeeded'
returning id, amount_paise, status;

insert into audit_logs (organization_id, restaurant_id, actor_id, actor_name, action, target)
select organization_id, id, 'platform', 'DineLoop support', 'payment.corrected', 'One line that says why'
from restaurants where id = 'OUTLET_ID';

commit;
```

One row must come back from the update. The sales report no longer counts the payment. If the visit is still open, the share can be paid again. A closed visit stays closed. Stamps and coupons that came with the visit stay.

If the method was wrong and the money is real, change `method` instead of `status`.

## An owner is locked out

Go through these in order.

1. **Wrong password.** `/auth/forgot-password` sends a link. The mail comes from Neon's shared sender, so ask them to look in spam.
2. **No mail arrives.** Check in the Neon console, under Auth, that the account exists and that the address is spelled right.
3. **They sign in but see no business.** Look the business up by email in [PLATFORM-ADMIN-GUIDE.md](PLATFORM-ADMIN-GUIDE.md#look-up-a-business). Either they used another email, someone removed them, or the business is suspended.
4. **Someone removed them.** The activity log says who. Another owner can invite them again. The app never lets the last owner be removed.
5. **They lost the email address.** Another owner can invite the new one. If they were the only owner, check who they are first, then follow [Give a business a new owner](PLATFORM-ADMIN-GUIDE.md#give-a-business-a-new-owner).

Never ask for a password. Never sign in as the customer. Take care with urgent calls: this is how someone would try to steal a business.

## A guest asks for their data, or wants it deleted

The restaurant decides about its guests' data, and DineLoop stores it for the restaurant. So the request goes through the restaurant. Pass it on the same day.

**Stop offers.** Any member of staff who can see customers records this on `/owner/customers`. The opt-out link of a message does the same.

**Show what is stored.** There is no export button for one guest. With the outlet's agreement:

```sql
select c.id as customer_id, c.name, c.phone_e164, c.created_at,
       (select count(*) from customer_visits v where v.customer_id = c.id) as visits,
       (select coalesce(sum(l.delta), 0) from loyalty_ledger l where l.customer_id = c.id) as stamps,
       (select jsonb_agg(jsonb_build_object('purpose', r.purpose, 'granted', r.granted, 'at', r.created_at, 'notice', r.notice_version) order by r.created_at)
          from consent_records r where r.customer_id = c.id) as consent
from customers c
where c.restaurant_id = 'OUTLET_ID' and c.phone_e164 = '+91XXXXXXXXXX';
```

**Delete.** This cannot be undone after the 24 hours of history. Check first that the person really owns the number, for example with a call back.

```sql
begin;

update bills b set receipt_email = null
from customer_visits v where v.session_id = b.session_id and v.customer_id = 'CUSTOMER_ID';

delete from outbox where restaurant_id = 'OUTLET_ID' and to_phone = '+91XXXXXXXXXX';

update game_plays set customer_id = null where customer_id = 'CUSTOMER_ID';

delete from customers where id = 'CUSTOMER_ID' and restaurant_id = 'OUTLET_ID' returning id;

commit;
```

This removes the number, name, stamps, visits and consent history of that guest at that outlet. Orders, bills and payments stay without a link to the person, because the restaurant needs them for its accounts. Coupons stay without an owner. A rating and its comment stay as well: delete the comment by hand if the person wrote their name in it.

The consent history is deleted too. Whether some proof of it must be kept needs a lawyer's answer. Restore points and temporary branches still hold the old data until they are deleted.

## After any incident

Write down: when it began and ended, what people noticed, the cause, what fixed it, and one change that would have prevented it. Then check that `Deploy` is green, `/api/health` is 200, and temporary Neon branches are gone.
