# API and Event Contract Guidelines

## API rules
Version contracts; authenticate and scope server-side; validate every input; return consistent safe error messages and correlation IDs; paginate/filter lists; use idempotency for order/payment/refund mutations; do not expose provider secrets.

## Proposed route map (not implemented)
| Method | Route | Purpose |
|---|---|---|
| GET | `/api/v1/sites/:siteId/context` | Validate QR/site context |
| GET | `/api/v1/outlets/:outletId/menu` | Active menu/availability |
| POST | `/api/v1/orders` | Create idempotent order |
| GET | `/api/v1/orders/:orderId` | Order status |
| POST | `/api/v1/orders/:orderId/cancel` | Request allowed cancellation |
| POST | `/api/v1/vendor/orders/:orderId/accept` | Accept order |
| POST | `/api/v1/vendor/orders/:orderId/ready` | Mark ready |
| PATCH | `/api/v1/vendor/items/:itemId/availability` | Update stock |
| GET | `/api/v1/vendor/settlements` | Statements |
| POST | `/api/v1/support/tickets` | Create issue |

## Events
`order.created`, `order.accepted`, `order.rejected`, `order.preparing`, `order.ready`, `order.collected`, `order.cancelled`, `payment.created`, `payment.succeeded`, `payment.failed`, `payment.unknown`, `refund.requested`, `refund.succeeded`, `inventory.updated`, `inventory.sold_out`, `settlement.imported`, `settlement.reconciled`, `support.ticket.created`.

## Event envelope
Event ID/type/schema version/time; tenant/site; aggregate ID; correlation ID; actor type/ID where permitted; payload and trace metadata. Avoid unnecessary PII.

Assume at-least-once delivery. Consumers must be idempotent. Persist before acknowledging. Use dead-letter queue and audited replay tool.
