# Entity relationship diagram

Every table and column of the database, made from `src/server/db/schema.ts`. There are 42 tables. What each table is for is in [DATABASE-DESIGN.md](DATABASE-DESIGN.md).

How to read it:

- `PK` is the primary key, `FK` a foreign key and `UK` a column that is unique on its own.
- The word on a line is the column that holds the link.
- `||` means exactly one, `|o` none or one, and `o{` any number.
- "can be empty" means the column may be null.
- Rules that need more than one column are listed under each diagram.

## All tables and links

Most tables also carry `restaurant_id` or `site_id`, so that the database can keep tenants apart. This first diagram leaves those lines out when another line already leads to the same outlet or campus.

```mermaid
erDiagram
  organizations ||--o{ brands : organization_id
  organizations |o--o{ restaurants : organization_id
  brands |o--o{ restaurants : brand_id
  organizations ||--o{ organization_members : organization_id
  app_users ||--o{ organization_members : user_id
  restaurants |o--o{ organization_members : restaurant_id
  organizations ||--o{ invitations : organization_id
  restaurants |o--o{ invitations : restaurant_id
  organizations ||--o| subscriptions : organization_id
  organizations ||--o{ audit_logs : organization_id
  restaurants ||--o{ staff_users : restaurant_id
  restaurants ||--o{ tables : restaurant_id
  tables ||--o{ table_sessions : table_id
  restaurants ||--o{ menu_categories : restaurant_id
  menu_categories ||--o{ menu_items : category_id
  menu_items ||--o{ item_variants : item_id
  menu_items ||--o{ item_allergens : item_id
  tables ||--o{ orders : table_id
  table_sessions ||--o{ orders : session_id
  orders ||--o{ order_items : order_id
  orders ||--o{ order_status_events : order_id
  tables ||--o{ service_requests : table_id
  table_sessions ||--o{ service_requests : session_id
  table_sessions ||--o| bills : session_id
  bills ||--o{ bill_shares : bill_id
  bill_shares ||--o{ payments : bill_share_id
  table_sessions ||--o| reviews : session_id
  tables ||--o{ reviews : table_id
  restaurants ||--o{ customers : restaurant_id
  customers ||--o{ consent_records : customer_id
  customers ||--o{ customer_visits : customer_id
  table_sessions ||--o{ customer_visits : session_id
  customers ||--o{ loyalty_ledger : customer_id
  customers |o--o{ coupons : customer_id
  table_sessions ||--o| game_plays : session_id
  restaurants ||--o{ owner_alerts : restaurant_id
  restaurants ||--o{ campaigns : restaurant_id
  restaurants ||--o{ outbox : restaurant_id
  organizations |o--o{ cafeteria_sites : organization_id
  cafeteria_sites ||--o{ cafeteria_outlets : site_id
  cafeteria_outlets ||--o{ cafeteria_menu_items : outlet_id
  cafeteria_sites ||--o{ entitlement_groups : site_id
  entitlement_groups ||--o{ cafeteria_members : group_id
  cafeteria_outlets ||--o{ cafeteria_orders : outlet_id
  cafeteria_members ||--o{ cafeteria_orders : member_id
  cafeteria_orders ||--o{ cafeteria_order_items : order_id
  cafeteria_orders ||--o{ subsidy_ledger : order_id
  cafeteria_members ||--o{ subsidy_ledger : member_id
  entitlement_groups ||--o{ subsidy_ledger : group_id
  otp_challenges
  rate_limits
```

## Business, team and plan

Who the customer is, who works there and what they pay for.

```mermaid
erDiagram
  organizations ||--o{ brands : organization_id
  organizations |o--o{ restaurants : organization_id
  brands |o--o{ restaurants : brand_id
  organizations ||--o{ organization_members : organization_id
  app_users ||--o{ organization_members : user_id
  restaurants |o--o{ organization_members : restaurant_id
  organizations ||--o{ invitations : organization_id
  restaurants |o--o{ invitations : restaurant_id
  organizations ||--o| subscriptions : organization_id
  organizations ||--o{ audit_logs : organization_id
  app_users {
    text id PK
    text email
    text name
    timestamptz created_at
  }
  organizations {
    text id PK
    text name
    text legal_name "can be empty"
    text category
    text gstin "can be empty"
    text phone "can be empty"
    text status
    boolean is_demo
    timestamptz created_at
  }
  brands {
    text id PK
    text organization_id FK
    text name
    timestamptz created_at
  }
  restaurants {
    text id PK
    text name
    text slug UK
    text city
    text timezone
    double tax_percent
    text upi_vpa
    boolean is_demo
    text google_review_url "can be empty"
    text organization_id FK "can be empty"
    text brand_id FK "can be empty"
    text status
    text phone "can be empty"
    text address "can be empty"
    text pin_code "can be empty"
    text fssai_license "can be empty"
    timestamptz created_at
  }
  organization_members {
    text id PK
    text organization_id FK
    text user_id FK
    text role
    text restaurant_id FK "can be empty"
    timestamptz created_at
  }
  invitations {
    text id PK
    text organization_id FK
    text email
    text role
    text restaurant_id FK "can be empty"
    text token_hash UK
    text invited_by
    timestamptz expires_at
    timestamptz accepted_at "can be empty"
    timestamptz revoked_at "can be empty"
    timestamptz created_at
  }
  subscriptions {
    text id PK
    text organization_id FK, UK
    text plan
    text cycle
    text status
    timestamptz trial_ends_at "can be empty"
    timestamptz current_period_end "can be empty"
    timestamptz created_at
    timestamptz updated_at
  }
  audit_logs {
    serial id PK
    text organization_id FK
    text restaurant_id "can be empty"
    text actor_id
    text actor_name
    text action
    text target "can be empty"
    jsonb detail "can be empty"
    timestamptz created_at
  }
```

Unique together:

- `organization_members`: `organization_id` + `user_id`

## Demo sign-in and limits

`staff_users` belongs to an outlet. The other two tables stand alone and are closed to the application role.

```mermaid
erDiagram
  restaurants ||--o{ staff_users : restaurant_id
  staff_users {
    text id PK
    text restaurant_id FK
    text name
    text phone
    text role
    boolean active
    integer session_epoch
    timestamptz created_at
  }
  otp_challenges {
    text id PK
    text phone
    text code_hash
    timestamptz expires_at
    integer attempts
    timestamptz consumed_at "can be empty"
    timestamptz created_at
  }
  rate_limits {
    text key PK
    integer count
    timestamptz reset_at
  }
```

Shown without columns, because they are in another diagram: `restaurants`.

Unique together:

- `staff_users`: `restaurant_id` + `phone`

## Tables, menu and orders

What guests order.

```mermaid
erDiagram
  restaurants ||--o{ tables : restaurant_id
  restaurants ||--o{ table_sessions : restaurant_id
  tables ||--o{ table_sessions : table_id
  restaurants ||--o{ menu_categories : restaurant_id
  restaurants ||--o{ menu_items : restaurant_id
  menu_categories ||--o{ menu_items : category_id
  menu_items ||--o{ item_variants : item_id
  restaurants ||--o{ item_variants : restaurant_id
  menu_items ||--o{ item_allergens : item_id
  restaurants ||--o{ orders : restaurant_id
  tables ||--o{ orders : table_id
  table_sessions ||--o{ orders : session_id
  orders ||--o{ order_items : order_id
  orders ||--o{ order_status_events : order_id
  restaurants ||--o{ service_requests : restaurant_id
  tables ||--o{ service_requests : table_id
  table_sessions ||--o{ service_requests : session_id
  tables {
    text id PK
    text restaurant_id FK
    text label
    integer seats
    text qr_token UK
    boolean active
    integer sort_order
  }
  table_sessions {
    text id PK
    text restaurant_id FK
    text table_id FK
    timestamptz opened_at
    timestamptz closed_at "can be empty"
    text coupon_id "can be empty"
  }
  menu_categories {
    text id PK
    text restaurant_id FK
    text name
    integer sort_order
  }
  menu_items {
    text id PK
    text restaurant_id FK
    text category_id FK
    text name
    text description
    boolean veg
    integer spice
    text station
    integer prep_minutes
    boolean available
    text photo_url "can be empty"
    text deal_label "can be empty"
    integer deal_percent_off "can be empty"
    integer sort_order
  }
  item_variants {
    text item_id PK, FK
    text id PK
    text restaurant_id FK
    text name
    integer price_paise
    integer sort_order
  }
  item_allergens {
    text item_id PK, FK
    text allergen PK
  }
  orders {
    text id PK
    text restaurant_id FK
    text table_id FK
    text session_id FK
    text status
    timestamptz created_at
  }
  order_items {
    serial id PK
    text order_id FK
    integer line_no
    text item_id
    text variant_id
    text name_snapshot
    text variant_snapshot
    integer unit_price_paise
    integer qty
    text note "can be empty"
    text station
    integer prep_minutes
    text kitchen_status
  }
  order_status_events {
    serial id PK
    text order_id FK
    text status
    timestamptz at
    text actor
  }
  service_requests {
    text id PK
    text restaurant_id FK
    text table_id FK
    text session_id FK
    text kind
    timestamptz created_at
    timestamptz resolved_at "can be empty"
    text resolved_by "can be empty"
  }
```

Shown without columns, because they are in another diagram: `restaurants`.

Unique together:

- `table_sessions`: one row without `closed_at` for each `table_id`

## Bills, payments and reviews

What guests pay and say.

```mermaid
erDiagram
  restaurants ||--o{ bills : restaurant_id
  table_sessions ||--o| bills : session_id
  bills ||--o{ bill_shares : bill_id
  restaurants ||--o{ payments : restaurant_id
  bill_shares ||--o{ payments : bill_share_id
  restaurants ||--o{ reviews : restaurant_id
  table_sessions ||--o| reviews : session_id
  tables ||--o{ reviews : table_id
  bills {
    text id PK
    text restaurant_id FK
    text session_id FK, UK
    jsonb lines
    integer subtotal_paise
    integer discount_paise
    text discount_label "can be empty"
    double tax_percent
    integer tax_paise
    double tip_percent
    integer tip_paise
    integer total_paise
    integer split_count
    text receipt_email "can be empty"
    timestamptz created_at
  }
  bill_shares {
    text id PK
    text bill_id FK
    integer idx
    integer amount_paise
  }
  payments {
    text id PK
    text restaurant_id FK
    text bill_share_id FK
    text method
    integer amount_paise
    text status
    text gateway
    text gateway_ref "can be empty"
    text confirmed_by "can be empty"
    timestamptz created_at
  }
  reviews {
    text id PK
    text restaurant_id FK
    text session_id FK, UK
    text table_id FK
    integer rating
    text comment "can be empty"
    text routed_to
    timestamptz created_at
  }
```

Shown without columns, because they are in another diagram: `restaurants`, `table_sessions`, `tables`.

Unique together:

- `bill_shares`: `bill_id` + `idx`
- `payments`: one row with status `succeeded` and one with status `pending` for each `bill_share_id`

## Customers and offers

What brings guests back.

```mermaid
erDiagram
  restaurants ||--o{ customers : restaurant_id
  restaurants ||--o{ consent_records : restaurant_id
  customers ||--o{ consent_records : customer_id
  restaurants ||--o{ customer_visits : restaurant_id
  customers ||--o{ customer_visits : customer_id
  table_sessions ||--o{ customer_visits : session_id
  restaurants ||--o{ loyalty_ledger : restaurant_id
  customers ||--o{ loyalty_ledger : customer_id
  restaurants ||--o{ coupons : restaurant_id
  customers |o--o{ coupons : customer_id
  restaurants ||--o{ game_plays : restaurant_id
  table_sessions ||--o| game_plays : session_id
  restaurants ||--o{ owner_alerts : restaurant_id
  restaurants ||--o{ campaigns : restaurant_id
  restaurants ||--o{ outbox : restaurant_id
  customers {
    text id PK
    text restaurant_id FK
    text phone_e164
    text name "can be empty"
    text opt_out_token UK
    timestamptz created_at
  }
  consent_records {
    text id PK
    text restaurant_id FK
    text customer_id FK
    text purpose
    boolean granted
    text notice_version
    text channel
    text session_id "can be empty"
    timestamptz created_at
  }
  customer_visits {
    text restaurant_id FK
    text customer_id PK, FK
    text session_id PK, FK
    timestamptz linked_at
  }
  loyalty_ledger {
    text id PK
    text restaurant_id FK
    text customer_id FK
    text session_id
    integer delta
    text reason
    timestamptz created_at
  }
  coupons {
    text id PK
    text restaurant_id FK
    text code
    text kind
    integer value
    text label
    integer min_bill_paise
    integer max_discount_paise "can be empty"
    timestamptz valid_from
    timestamptz valid_to
    text source
    text customer_id FK "can be empty"
    text campaign_id "can be empty"
    text won_session_id "can be empty"
    text redeemed_session_id UK "can be empty"
    timestamptz redeemed_at "can be empty"
    timestamptz created_at
  }
  game_plays {
    text id PK
    text restaurant_id FK
    text session_id FK, UK
    text customer_id "can be empty"
    text game
    text prize_id
    text coupon_id
    timestamptz played_at
  }
  owner_alerts {
    text id PK
    text restaurant_id FK
    text kind
    text review_id "can be empty"
    text session_id "can be empty"
    text message
    timestamptz created_at
    timestamptz resolved_at "can be empty"
    text resolved_by "can be empty"
  }
  campaigns {
    text id PK
    text restaurant_id FK
    text name
    text template
    text audience
    text offer_kind
    integer offer_value
    text detail "can be empty"
    integer recipients
    integer skipped
    text created_by
    timestamptz created_at
  }
  outbox {
    text id PK
    text restaurant_id FK
    text channel
    text category
    text to_phone
    text customer_id "can be empty"
    text campaign_id "can be empty"
    text body
    text status
    text adapter
    timestamptz created_at
  }
```

Shown without columns, because they are in another diagram: `restaurants`, `table_sessions`.

Unique together:

- `customers`: `restaurant_id` + `phone_e164`
- `loyalty_ledger`: `customer_id` + `session_id` + `reason`
- `coupons`: `restaurant_id` + `code`

## Campus

Counters, members, meal benefits and orders.

```mermaid
erDiagram
  organizations |o--o{ cafeteria_sites : organization_id
  cafeteria_sites ||--o{ cafeteria_outlets : site_id
  cafeteria_sites ||--o{ cafeteria_menu_items : site_id
  cafeteria_outlets ||--o{ cafeteria_menu_items : outlet_id
  cafeteria_sites ||--o{ entitlement_groups : site_id
  cafeteria_sites ||--o{ cafeteria_members : site_id
  entitlement_groups ||--o{ cafeteria_members : group_id
  cafeteria_sites ||--o{ cafeteria_orders : site_id
  cafeteria_outlets ||--o{ cafeteria_orders : outlet_id
  cafeteria_members ||--o{ cafeteria_orders : member_id
  cafeteria_orders ||--o{ cafeteria_order_items : order_id
  cafeteria_sites ||--o{ subsidy_ledger : site_id
  cafeteria_orders ||--o{ subsidy_ledger : order_id
  cafeteria_members ||--o{ subsidy_ledger : member_id
  entitlement_groups ||--o{ subsidy_ledger : group_id
  cafeteria_sites {
    text id PK
    text organization_id FK "can be empty"
    text name
    text city
    boolean is_demo
    timestamptz created_at
  }
  cafeteria_outlets {
    text id PK
    text site_id FK
    text name
    text vendor_name
    text qr_token UK
    boolean active
    integer sort_order
  }
  cafeteria_menu_items {
    text id PK
    text site_id FK
    text outlet_id FK
    text name
    integer price_paise
    boolean veg
    boolean available
    integer sort_order
  }
  entitlement_groups {
    text id PK
    text site_id FK
    text name
    text kind
    integer percent_covered
    integer daily_cap_paise "can be empty"
  }
  cafeteria_members {
    text id PK
    text site_id FK
    text employee_code
    text display_name
    text group_id FK
    boolean active
  }
  cafeteria_orders {
    text id PK
    text site_id FK
    text outlet_id FK
    text member_id FK
    text pickup_token
    text status
    integer gross_paise
    integer subsidy_paise
    integer diner_payable_paise
    timestamptz counter_paid_at "can be empty"
    timestamptz created_at
  }
  cafeteria_order_items {
    serial id PK
    text order_id FK
    text item_id
    text name_snapshot
    integer unit_price_paise
    integer qty
  }
  subsidy_ledger {
    text id PK
    text site_id FK
    text order_id FK
    text member_id FK
    text group_id FK
    integer amount_paise
    timestamptz created_at
  }
```

Shown without columns, because they are in another diagram: `organizations`.

Unique together:

- `cafeteria_members`: `site_id` + `employee_code`
- `cafeteria_orders`: `site_id` + `pickup_token`

## What happens when a parent is deleted

| Rule | Links |
| --- | --- |
| Refused while children exist (`restrict`) | `cafeteria_sites.organization_id`, `restaurants.organization_id` |
| Refused while children exist (`no action`) | `cafeteria_members.group_id`, `cafeteria_orders.member_id`, `menu_items.category_id`, `subsidy_ledger.member_id`, `subsidy_ledger.group_id` |
| The link becomes empty (`set null`) | `coupons.customer_id`, `restaurants.brand_id` |
| The child is deleted too (`cascade`) | The other 57 links |

Some columns hold the id of another row without a foreign key, for example `table_sessions.coupon_id`. They are listed in [DATABASE-DESIGN.md](DATABASE-DESIGN.md) and have no line here.
