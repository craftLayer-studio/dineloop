# Reliability and Observability

## Pilot SLO hypotheses (do not advertise until staffed/tested)
- Customer menu/API 99.5% during contracted meal service hours.
- Order API p95 <2 seconds excluding PSP latency.
- Vendor queue updates visible within 5 seconds under normal network.
- Critical issue acknowledged within 15 minutes during staffed meal windows.

## Golden signals
Latency p50/p95/p99; request/order/webhook volume; error rates; DB/queue/worker saturation.

## Business signals
Order fulfilment; payment unknown age; duplicate order/refund; out-of-stock cancellation; vendor accept time; ready-to-collect time; settlement mismatch amount/count/age; support tickets per 1,000 orders.

## Logs
Structured logs include correlation ID, internal tenant/site IDs, non-secret order/payment reference, route/status/latency/error. Never log credential or sensitive payment data.

## Alerts
Provider webhook outage; rising unknown payments; order creation failures; stuck queue; tenant breach; DB unavailable; settlement mismatch threshold. Low severity goes to dashboards.

## Runbooks
Payment pending, PSP outage, duplicate order, settlement mismatch, vendor device offline, stale menu, data incident and rollback.
