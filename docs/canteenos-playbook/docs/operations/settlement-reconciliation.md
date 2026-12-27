# Settlement and Reconciliation SOP

## Goal
Trace every amount from order to payment, provider settlement, bank credit and vendor statement.

## Daily steps
1. Import provider transactions/webhooks.
2. Deduplicate event/transaction references.
3. Match payment to order and tenant.
4. Match refunds/chargebacks to original transaction.
5. Import provider settlement report.
6. Match batch to ledger and bank statement.
7. Calculate vendor payable under contract.
8. Generate itemised statements.
9. Create exceptions for unmatched/short/duplicate/late amounts.
10. Assign owner, age and resolution evidence.

## Statement fields
Opening balance; eligible gross; direct/non-commissionable orders; discounts and payer; vendor food taxes as advised by CA; refunds; platform fees and tax; PSP fees and tax; adjustments/chargebacks; payout reference/date; closing payable/receivable.

## Controls
Maker/checker for adjustments; never edit original transactions; reconcile by count and amount; age buckets same day, 1–2, 3–7, >7 days; daily exception review in pilot; weekly finance signoff; monthly close.

## Exception catalogue
Missing provider event; unknown payment; order without payment; payment without order; duplicate charge/refund; short/over settlement; delayed bank credit; bank detail mismatch; fee/tax mismatch; disputed adjustment.

Do not expose full bank details in statements/support. Mask identifiers.
