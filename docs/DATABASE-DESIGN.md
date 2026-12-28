# Database design

One Postgres database holds everything. The schema is `src/server/db/schema.ts` (42 tables, Drizzle ORM). The SQL that builds it is in `drizzle/`. A diagram of every table is in [ENTITY-RELATIONSHIP-DIAGRAM.md](ENTITY-RELATIONSHIP-DIAGRAM.md).

## Rules that hold everywhere

- **Money is whole paise** in an `integer` column whose name ends in `_paise`. The type goes up to ₹2,14,74,836 per value. Percentages are `double precision` or `integer`.
- **Times are UTC** (`timestamptz`). A business day is counted in Indian time in the code.
- **Ids are text** and random. Only pure log and line tables use a running number.
- **Old bills do not change.** Order lines, bill lines and prices are copied when they are made. `order_items` has no foreign key to the menu, so a dish can be edited or deleted later.
- **Phone numbers** are stored in international form (`+91…`).
- **Every tenant row has an owner**: `restaurant_id`, `organization_id` or `site_id`, or a parent row that has one. Row-level security uses it. See [MULTITENANCY.md](MULTITENANCY.md).
- **Status columns are text.** The allowed values are types in the code. The database has no check constraint for them.

## Tables

### Business and access

| Table | One row is | Notes |
| --- | --- | --- |
| `app_users` | A person with an email account | The id is the Neon Auth user id. Name and email are copied. The password is never here. |
| `organizations` | A business | `status` active or suspended, `is_demo`, legal name, GSTIN |
| `brands` | A brand of a business | Made with the business. No screen edits it. |
| `restaurants` | An outlet | `status` draft or published, GST percent, UPI ID, address, FSSAI number, review link |
| `organization_members` | A person's place in a business | One role. `restaurant_id` limits it to one outlet, and null means all outlets. Unique for each person and business. |
| `invitations` | An invitation link | Only the hash of the token is stored. Has an expiry, and an accepted or revoked time. |
| `subscriptions` | The plan of a business | One for each organization. Plan, cycle, status, trial end, period end. Not mixed with guest payments. |
| `audit_logs` | One change by a team member | Who, what, on what, and a few details as JSON. Append-only. |

### Sign-in and limits

| Table | One row is | Notes |
| --- | --- | --- |
| `staff_users` | A demo staff member with a phone number | `session_epoch` goes up to end old sessions |
| `otp_challenges` | A demo sign-in code | Only a keyed hash of the code, an expiry, an attempt count and a used time |
| `rate_limits` | A counter for one limit | The key is a hash, so no address or phone number is stored in clear |

### Tables, menu and orders

| Table | One row is | Notes |
| --- | --- | --- |
| `tables` | A table in the outlet | `qr_token` is unique. A removed table becomes inactive and keeps its history. |
| `table_sessions` | One visit at a table | At most one open visit for each table |
| `menu_categories` | A heading of the menu | |
| `menu_items` | A dish | Veg flag, spice, station, preparation time, availability, deal |
| `item_variants` | A size of a dish with its price | Key is the dish and the size id |
| `item_allergens` | An allergen of a dish | |
| `orders` | One order sent from a table | placed, confirmed, cooking, ready, served or cancelled |
| `order_items` | One line of an order | Name, size, price and station are copies. `kitchen_status` is queued, cooking or ready. |
| `order_status_events` | One status change of an order | Who did it and when. Append-only. |
| `service_requests` | A call for a waiter or for the bill | |

### Bills and payments

| Table | One row is | Notes |
| --- | --- | --- |
| `bills` | The bill of a visit | One for each visit. Lines, discount, GST, tip and total as they were. |
| `bill_shares` | One part of a split bill | The parts always add up to the total |
| `payments` | One try to pay a share | `pending` is a guest's claim, `succeeded` is confirmed by staff, `failed` is refused. `gateway` is `manual` or `simulated`. |
| `reviews` | The rating of a visit | One for each visit |

### Customers and offers

| Table | One row is | Notes |
| --- | --- | --- |
| `customers` | A guest who gave a number at one outlet | Unique for each outlet and number. `opt_out_token` is the key of the unsubscribe link. |
| `consent_records` | One yes or no for one purpose | `service` or `marketing`, with the notice version and channel. Append-only. The latest row counts. |
| `customer_visits` | A link between a customer and a visit | |
| `loyalty_ledger` | Stamps added or used | Append-only. One earn row for each customer and visit. |
| `coupons` | One discount code | From the wheel, a full card or a campaign. Can be used in one visit only. |
| `game_plays` | One spin of the wheel | One for each visit |
| `owner_alerts` | A low rating to follow up | |
| `campaigns` | One campaign that was sent | Counts of people reached and skipped |
| `outbox` | One simulated message | Nothing leaves the server. The status is `simulated_sent`. |

### Campus

| Table | One row is | Notes |
| --- | --- | --- |
| `cafeteria_sites` | A campus | Belongs to an organization |
| `cafeteria_outlets` | A counter | `qr_token` is unique. `active` false means paused. |
| `cafeteria_menu_items` | A dish at a counter | |
| `entitlement_groups` | A meal benefit rule | full, part or none, the percent covered and a daily cap |
| `cafeteria_members` | A person who may order | Unique for each campus and employee code |
| `cafeteria_orders` | One counter order | Gross, subsidy and the part the diner pays. `pickup_token` is unique in the campus. `counter_paid_at` is set by staff. |
| `cafeteria_order_items` | One line of a counter order | Copies |
| `subsidy_ledger` | Money the institution covers for one order | Append-only. A cancelled order adds a negative row. |

## Rules the database enforces itself

These hold even when two requests arrive at the same moment.

| Rule | How |
| --- | --- |
| One open visit for each table | Partial unique index `table_sessions_one_open` |
| One bill, one review and one spin for each visit | Unique `session_id` |
| One confirmed payment for each share | Partial unique index `payments_one_success` |
| One claim waiting for each share | Partial unique index `payments_one_pending` |
| One stamp for each customer and visit | Unique index `loyalty_once_per_visit` |
| A coupon is used in one visit at most | Unique `redeemed_session_id` |
| One membership for each person and business | Unique index `organization_members_org_user` |
| One plan for each business | Unique `organization_id` in `subscriptions` |
| A business with outlets or a campus cannot be deleted by accident | Foreign keys with `restrict` |
| A tenant sees only its own rows | Row-level security |
| History cannot be edited | `UPDATE` and `DELETE` are revoked for the application role |

Links kept as plain text, without a foreign key: `table_sessions.coupon_id`, `coupons.campaign_id`, `coupons.won_session_id`, `coupons.redeemed_session_id`, `loyalty_ledger.session_id`, `consent_records.session_id`, `game_plays.customer_id`, `game_plays.coupon_id`, `owner_alerts.review_id`, `owner_alerts.session_id`, `outbox.customer_id`, `outbox.campaign_id`, `audit_logs.restaurant_id`, `invitations.invited_by` and the item ids in order lines.

## Deleting

- Most children are deleted with their parent (`cascade`).
- The application role cannot delete payments, orders, customers or subscriptions.
- A dish, a category and a member can be deleted. A table is only made inactive.
- Making a bill again (before anyone has paid) deletes the old bill, its shares and any refused claims on them.
- Nothing is deleted by age. See [PRIVACY-SECURITY.md](PRIVACY-SECURITY.md).

## Migrations

| File | Adds |
| --- | --- |
| `0000_init` | Restaurants, staff, tables, menu, orders, bills, payments, reviews |
| `0001_growth` | Customers, consent, loyalty, coupons, games, alerts, campaigns, outbox |
| `0002_sweet_iron_lad` | Campus tables |
| `0003_abnormal_lady_vermin` | `counter_paid_at` on campus orders |
| `0004_plain_dagger` | Kitchen status for each order line, filled in for old orders |
| `0005_tenancy` | Organizations, brands, people, members, invitations, plans, activity log, rate limits, new outlet columns |
| `0006_row_level_security` | Gives every existing outlet an organization, then the role, policies and grants |
| `0007_keep_businesses` | Refuses `truncate` on the outlets, so an old build cannot empty them |

`0005` to `0007` only add things. The build before them keeps working on the new schema, so the order at a release is: migrate first, deploy second. The reasons are in [ADR 0006](ADR/0006-migrations-by-hand-before-a-release.md) and the steps in [DEPLOYMENT.md](DEPLOYMENT.md).

To change the schema:

1. Edit `src/server/db/schema.ts`.
2. Run `pnpm db:generate` and read the SQL.
3. For a new table, add row-level security, a policy and grants to the same file.
4. Run the tests. They build a database from the migrations.
5. Try it on staging before production.

There are no "down" migrations. Going back means restoring the database: see [BACKUP-RESTORE.md](BACKUP-RESTORE.md).

## Known limits

- One amount cannot be above ₹2,14,74,836, the limit of an `integer` in paise. Report sums have no such limit.
- Reports are worked out from the order rows each time. There are no summary tables.
- Orders, events and messages grow without an archive.
- There is one tax rate for each outlet. There is no invoice number series and no tax invoice.

## Related documents

[ENTITY-RELATIONSHIP-DIAGRAM.md](ENTITY-RELATIONSHIP-DIAGRAM.md), [MULTITENANCY.md](MULTITENANCY.md), [PAYMENT-ARCHITECTURE.md](PAYMENT-ARCHITECTURE.md), [SUBSCRIPTION-BILLING.md](SUBSCRIPTION-BILLING.md)
