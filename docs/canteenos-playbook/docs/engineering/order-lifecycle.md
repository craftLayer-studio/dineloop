# Order Lifecycle and Kitchen Operations

## Separate state machines
Order: `DRAFT → PLACED → ACCEPTED → PREPARING → READY → COLLECTED`; exceptions: `REJECTED`, `CANCELLED`, `EXPIRED`, `REFUND_REQUIRED`, `FULFILMENT_EXCEPTION`.

Payment: `NOT_REQUIRED`, `PENDING`, `SUCCEEDED`, `FAILED`, `UNKNOWN`, `REFUND_PENDING`, `REFUNDED`, `PARTIALLY_REFUNDED`.

## Creation safeguards
Validate outlet open and item availability; atomically reserve stock or explicitly use best-effort confirmation; snapshot price/modifiers; enforce idempotency; calculate totals server-side; create payment intent only via approved server integration.

## Vendor workflow
New order appears once; accept/reject within configured SLA; rejection reason informs diner; KOT shows ticket, time, pickup promise, items/modifiers; READY is sent only after vendor action; collection token is single-use/protected against replay.

## Cancellations
Define by stage and site contract. Before acceptance may auto-cancel; during prep follows policy; after READY may be ineligible unless service failed. Explain before payment, record actor/reason.

## Peak load
Backpressure and outlet capacity limits; pause/slow ordering if queue is unsafe; honest ETA; stuck-order alerts; no duplicate ticket after refresh/retry.

## Offline
Cached queue must show stale/synced status. Do not silently accept offline online-paid orders unless explicitly supported by approved model. Reconcile conflicts deterministically after reconnection.
