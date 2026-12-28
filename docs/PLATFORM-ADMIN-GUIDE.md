# Platform admin guide

For whoever runs DineLoop itself, across all businesses.

**There is no platform admin screen.** No role in the app can see more than one business it is a member of. Everything on this page is done in the Neon SQL editor or with command line tools, by someone with access to the Neon project and the Cloudflare account.

## Before you change anything

- This is production data of real businesses. Get the owner's approval first, and write down who asked for it.
- The SQL editor logs in as the owner of the tables. **Row-level security does not protect you there.** A missing `where` changes every business.
- Pick the `production` branch on purpose, or `staging` to practise.
- Look first with `select`. Change inside `begin; … commit;` and check the returned rows before `commit`. Use `rollback;` when the count is not what you expected.
- The statements here and in the runbook were run on 2026-12-28 against an in-memory database with the real migrations. They have not been run on production.
- Add an `audit_logs` row for each change, as below. The business then sees it on its activity page. Never write a phone number, a guest's email or a token there.

In the examples, replace `ORG_ID`, `OUTLET_ID` and the email. Ids look like `org_1a2b…`. The demo business is `org-juniper-kitchen`. Do not change its plan or status.

## Look up a business

By the email of someone on the team:

```sql
select o.id as organization_id, o.name, o.status, o.created_at, m.role, u.email,
       s.plan, s.status as plan_status, s.trial_ends_at, s.current_period_end
from app_users u
join organization_members m on m.user_id = u.id
join organizations o on o.id = m.organization_id
left join subscriptions s on s.organization_id = o.id
where u.email = lower('owner@example.com');
```

Its outlets, with a sign of life:

```sql
select r.id as outlet_id, r.name, r.city, r.status,
       (select count(*) from tables t where t.restaurant_id = r.id and t.active) as tables,
       (select max(x.created_at) from orders x where x.restaurant_id = r.id) as last_order
from restaurants r
where r.organization_id = 'ORG_ID'
order by r.created_at;
```

All businesses, newest first:

```sql
select o.id, o.name, o.status, s.plan, s.status as plan_status, s.trial_ends_at, s.current_period_end
from organizations o left join subscriptions s on s.organization_id = o.id
where not o.is_demo
order by o.created_at desc
limit 100;
```

## Switch a plan on

Do this after the money has arrived. Plans are `starter`, `growth` and `pro`. Cycles are `monthly` and `yearly`.

```sql
begin;

update subscriptions
set plan = 'growth', cycle = 'yearly', status = 'active', trial_ends_at = null,
    current_period_end = now() + interval '1 year', updated_at = now()
where organization_id = 'ORG_ID'
returning plan, cycle, status, current_period_end;

insert into audit_logs (organization_id, actor_id, actor_name, action, target)
values ('ORG_ID', 'platform', 'DineLoop support', 'plan.switched_on', 'Growth, yearly');

commit;
```

The change works on the next page load. **An active plan does not end by itself.** Put the end date in a calendar, and check this list each week:

```sql
select o.name, s.organization_id, s.plan, s.status, s.current_period_end
from subscriptions s join organizations o on o.id = s.organization_id
where not o.is_demo and s.status = 'active' and s.current_period_end < now() + interval '14 days'
order by s.current_period_end;
```

## Stop a plan, or give more trial days

To stop at the end of the paid period, use `cancelled`. The features stay on until `current_period_end`.

```sql
update subscriptions set status = 'cancelled', updated_at = now()
where organization_id = 'ORG_ID' returning plan, status, current_period_end;
```

For more trial days:

```sql
update subscriptions set status = 'trialing', trial_ends_at = now() + interval '7 days', updated_at = now()
where organization_id = 'ORG_ID' and status = 'trialing' returning trial_ends_at;
```

`past_due` keeps all features on and shows "Payment due". Set it back to `active` when the money arrives. What each state does is in [SUBSCRIPTION-BILLING.md](SUBSCRIPTION-BILLING.md#states).

## Suspend a business

Suspending takes effect on the next request. The team can no longer open the business. Guests who scan a code see that the restaurant is not taking orders. Open invitations stop working. Nothing is deleted.

This stops a running restaurant in the middle of service. Tell the owner first, unless there is abuse.

```sql
begin;
update organizations set status = 'suspended' where id = 'ORG_ID' and not is_demo returning name, status;
insert into audit_logs (organization_id, actor_id, actor_name, action, target)
values ('ORG_ID', 'platform', 'DineLoop support', 'business.suspended', 'Reason in one line');
commit;
```

To lift it, run the same with `status = 'active'` and the action `business.reactivated`.

To close one outlet only, set `restaurants.status` to `draft`. Its owner can do that alone on the setup page.

## Give a business a new owner

Use this only when the last owner can no longer sign in, and after you have proof that the person speaks for the business. First try the normal ways in [RUNBOOK.md](RUNBOOK.md#an-owner-is-locked-out).

The new owner creates an account at `/auth/sign-up`. Then:

```sql
begin;

insert into app_users (id, email, name)
select id::text, lower(email), name from neon_auth."user" where lower(email) = 'new-owner@example.com'
on conflict (id) do nothing;

insert into organization_members (id, organization_id, user_id, role)
select 'mbr_' || substr(md5(random()::text), 1, 16), 'ORG_ID', id, 'owner'
from app_users where email = 'new-owner@example.com'
returning id, role;

insert into audit_logs (organization_id, actor_id, actor_name, action, target)
values ('ORG_ID', 'platform', 'DineLoop support', 'team.owner_added', 'Reason in one line');

commit;
```

One row must come back from the second statement. With no row, the person has no account yet. The new owner can then remove the old one on the team page.

## Delete a business

There is no tested procedure for this, in the app or here. Suspend it and keep the data until the legal retention time for bills has been checked with an accountant. For the data of one guest, see [RUNBOOK.md](RUNBOOK.md#a-guest-asks-for-their-data-or-wants-it-deleted).

## Other tools

| Task | Command or place |
|---|---|
| Is the site healthy | `curl -s https://dineloop.craftlayer.store/api/health` |
| Errors | [MONITORING-OPERATIONS.md](MONITORING-OPERATIONS.md) |
| Which version is live | `wrangler deployments list` |
| Accounts and their sign-in | Neon console, branch `production`, Auth |
| Reset the demo | Sign in to the demo as owner, then "Reset demo". Or `pnpm db:reset` with the database address. Both touch only the demo |

The activity page shows the actions above in plain words, for example "DineLoop support plan switched on". They have no sentence of their own yet in `src/components/business/audit-text.ts`.
