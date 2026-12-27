# Support, Refunds and Escalations

## Channels
In-app order support; vendor support; institution escalation; staffed email/phone/WhatsApp business where available.

## Ticket fields
Ticket ID, actor, site/outlet, order/payment reference, category/severity, description, optional attachment, privacy scope, owner, timestamps, SLA, status, resolution and refund reference.

## Severity (pilot proposals)
| Severity | Example | Initial response target |
|---|---|---|
| P0 | Suspected breach, systemic wrong charge, food safety incident | Immediate incident lead; 15 min during staffed service |
| P1 | Payment deducted/order unknown, broad outage | 15 min during meal window |
| P2 | One order not accepted, refund delay | 1 business hour during service |
| P3 | Menu correction/general suggestion | 1 business day |

Only advertise targets when staffing supports them.

## Payment deducted/order unknown
Ask user not to retry; locate by permitted reference; verify webhook/provider status server-side; confirm order or safe-fail; refund only under policy/provider; communicate actual status; close only after reconciliation.

## Refund controls
Published eligibility/cutoff; actor/reason/amount/approver; provider API and idempotency; pending/succeeded/failed visible; original charge and refund ledger trail preserved; ageing escalated.

## Metrics
First response, resolution time, reopen rate, tickets/1,000 orders, payment issue age, refund age, optional CSAT and recurring root cause.
