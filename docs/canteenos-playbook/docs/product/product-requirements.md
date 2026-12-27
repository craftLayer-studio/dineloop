# Product Requirements Document (PRD)

## Summary
Build a multi-tenant platform for food outlets inside institutions. First release: one pilot institution, 3–5 vendors, customer PWA, vendor PWA and institution admin portal.

## Goals
- Reduce menu-to-order friction.
- Give vendors dependable kitchen workflow and fee transparency.
- Give institutions accurate outlet, transaction and issue reporting.
- Record payment/refund/settlement events audibly.
- Validate institution willingness to pay and vendor retention.

## Non-goals for MVP
City-wide delivery; procurement marketplace; stored-value wallet; complex multi-vendor basket; AI recommendations/dynamic pricing; native apps unless validated; full cafeteria staffing/outsourcing.

## Actors
Diner; vendor owner; vendor staff; institution admin; finance user; support agent; platform admin.

## Diner requirements
- QR/link opens correct site/outlet context.
- Browse active menu and availability.
- Cart, modifiers and clear total/tax/fees.
- Approved payment or allowed pay-at-counter.
- Server-authoritative order status and pickup token.
- Reorder/favourites; optional feedback with skip; order-specific support/refund status.

## Vendor requirements
- Live order queue; accept/reject with reason and ETA.
- KOT/print-friendly view where needed.
- Preparing/ready/collected controls.
- Pause outlet/item; quantity-based stock.
- Menu/price management with audit history.
- Daily sales, order count and item summary.
- Itemised fees/transaction exports.
- Staff roles, shift handover and basic offline continuity.

## Institution requirements
- Site/outlet/vendor directory; approvals and document expiry.
- Subsidy/entitlement only after legal/contract validation.
- Reports, complaints, role-based access and exports.

## Platform operations
Payment/order event inspector, refund approvals, vendor onboarding review, reconciliation exceptions, support SLA and tenant audit log.

## Quality attributes
Tenant isolation; idempotent order/payment operations; explicit pending/failed/paid states; mobile accessibility; low-network performance; safe logs; exportable data.

## Proposed pilot gates (targets, not benchmarks)
3+ live vendors; 300 eligible diners; 95%+ paid orders reach terminal state without manual intervention; 99%+ payment-to-ledger reconciliation after settlement window; no unresolved high-severity tenant/payment defects; weekly active user target 40% of registered users; vendors can explain every deduction; institution gives explicit renew/no-renew decision.

## Open questions
SSO/import; payment provider and merchant model; pay-at-counter; existing POS; subsidy in pilot; printer/KDS needs; institution visibility into diner-level data.

## Release gate
No live money before PSP approval, legal/CA review, sandbox reconciliation, refund tests, support escalation and signed terms.
