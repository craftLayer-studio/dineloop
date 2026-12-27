# Analytics Event Taxonomy

## Rules
Stable names/schema versions; no PII in product analytics; use pseudonymous tenant/site/outlet IDs; do not log payment credentials or free-text complaint bodies.

## Diner
`site_context_opened`, `menu_viewed`, `item_added_to_cart`, `checkout_started`, `payment_initiated`, `payment_confirmed`, `payment_failed`, `order_placed`, `order_status_viewed`, `pickup_token_viewed`, `order_collected`, `support_ticket_created`, `feedback_submitted`.

## Vendor
`vendor_order_seen`, `vendor_order_accepted`, `vendor_order_rejected`, `vendor_order_preparing`, `vendor_order_ready`, `vendor_order_collected`, `menu_item_paused`, `inventory_updated`, `vendor_statement_viewed`, `vendor_reconciliation_issue_created`.

## Institution
`outlet_created`, `vendor_approved`, `report_viewed`, `document_expiry_alerted`, `complaint_assigned`, `complaint_resolved`, `settlement_exception_reviewed`.

## Event properties
Event ID, schema version, timestamp, actor type, tenant/site/outlet reference, correlation ID, app version and state/result. Restrict raw data access and retention.
