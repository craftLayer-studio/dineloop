# Financial Model and Unit Economics

This is a model specification, not a forecast. Populate with pilot evidence.

## Definitions
- GMV: value of food orders within the defined scope.
- Platform revenue: fees earned under contracts and accounting rules.
- Vendor payable: amount owed to vendor; not platform revenue.
- Cash collected: funds received; not profit.
- Contribution: recognised revenue less variable site/order costs.

## Core formulas
- Monthly GMV = active diners × orders per diner × average order value.
- Eligible GMV = order value covered by the fee contract.
- Commission revenue = eligible GMV × contracted commission.
- SaaS revenue = institution subscription + vendor subscriptions.
- Net revenue = recognised SaaS + fees + services − credits/discounts.
- Contribution = net revenue − PSP fees (where borne) − support/hosting/site cost − direct service costs.
- B2B CAC = sales + marketing + presales + pilot labour + travel / new paying institutions.
- Payback months = CAC / monthly gross profit attributable to the account.

## Example (illustrative)
800 active diners × 15 orders/month × ₹80 AOV = ₹9,60,000 GMV/month. At 0% commission, SaaS can still generate platform revenue. At 0.5% on all eligible GMV, gross fee is ₹4,800 before tax, refunds, exemptions and expenses. Not GoKhana data.

## Dashboards
GMV by site/outlet/payment mode; recognised revenue by stream; vendor payable aging; provider fees/chargebacks; refund liability; contribution by site; CAC/payback; cash runway and overdue receivables.

## Controls
Append-only ledgers, maker-checker adjustments, provider-to-bank reconciliation, monthly CA-reviewed close, no card PAN/CVV/UPI PIN storage, and separate treatment of operating funds and any regulated settlement funds as advised by counsel/provider.
