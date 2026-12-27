# Testing Strategy

## Layers
Unit (pricing, state transitions, fees, ledger, permissions); integration (DB, webhook, PSP sandbox, outbox, notification); contract (API/event/PSP fixtures); E2E (browse/order/accept/ready/collect/refund/statement/admin); load (meal peak/webhook burst); security (tenant/IDOR/roles/rate limits/session/uploads); accessibility; recovery (restore/queue replay/provider outage).

## Money test cases
1. Payment success/order accepted.
2. Payment failure/no paid order.
3. Webhook before browser return.
4. Browser return before webhook.
5. Duplicate/delayed/out-of-order webhook.
6. Payment unknown.
7. Full/partial refund.
8. Duplicate refund request.
9. Fee/tax reconciliation.
10. Subsidy + employee contribution if enabled.
11. Settlement short/overpayment.
12. Rounding/tax boundaries.
13. Cancel after vendor acceptance.

## Release gate
Critical tests pass; type/lint/security checks; migration reviewed; PSP sandbox and webhook tests pass; dashboards/runbooks ready; feature flag and rollback defined.
