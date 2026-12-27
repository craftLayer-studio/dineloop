# Payments, Double-Entry Ledger and Settlement

> Product controls only; not legal permission to collect or route funds. Before production, approve merchant-of-record/agent role, PSP product, settlement, chargeback/refund liability and GST/accounting with provider, lawyer and CA.

## Payment models to evaluate
1. **Direct-to-vendor:** diner pays vendor's eligible payment account/QR; platform records order/payment evidence where integration permits; SaaS billed separately.
2. **Vendor-integrated checkout:** vendor is merchant under provider arrangement; provider settles to vendor.
3. **Approved marketplace settlement:** provider product designed for linked merchant/split settlement, after underwriting/KYC/legal review.
4. **Pay at counter:** reconcile counter receipt separately.

A normal gateway account does not automatically support marketplace splitting. Do not collect customer funds into an ordinary operating account for informal onward transfer.

## Payment state
`CREATED → REQUIRES_ACTION → PROCESSING → SUCCEEDED | FAILED | UNKNOWN → REFUND_PENDING → PARTIALLY_REFUNDED | REFUNDED`.
`UNKNOWN` is real. Never infer success from browser redirect. Verify signed webhook/provider status. Avoid retrying charge until status is resolved.

## Keep separate
Order state and payment state are independent. A paid order can be rejected and need refund; an unpaid order may be held only if policy permits.

## Ledger invariants
- Append-only journal; corrections use reversing/adjusting entries.
- Every transaction balances (debits = credits).
- Source reference links to order/payment/refund/fee/invoice.
- Entries include timestamp, currency, amount, account, tenant, counterparty and idempotency/source key.
- Vendor payable, platform revenue, provider expense, tax liability, discount sponsor and refund liability are separate accounts.
- GMV is an operating metric, not automatically platform revenue.

## Fee schedule fields
Payer; rate/fixed fee; fee base; eligible order types; discounts/refunds/chargebacks treatment; caps/minimums; effective date/version; tax; rounding; settlement timing; dispute window. Never hard-code “2% gateway”: use provider contract configuration and actual fee events.

## Reconciliation
Match order→payment intent; provider transactions→webhook inbox; provider settlement report→ledger; bank credit→settlement; vendor payable→payout proof; refund/chargeback→original payment. Every mismatch becomes an owned exception with amount, age, cause and resolution evidence.

## Refund controls
Eligibility and payer defined by contract; provider refund API; idempotency; original charge retained with reversing entry; pending/succeeded/failed visible; ageing escalated.

## Security
Provider-hosted/tokenised checkout. Never store PAN/CVV/UPI PIN. Verify webhook signatures and replay window. Rotate secrets; restrict finance exports; redact PII from logs.
