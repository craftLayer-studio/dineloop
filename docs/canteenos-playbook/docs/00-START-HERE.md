# Start Here — Human and Agent Map

## One-minute brief
CanteenOS is a proposed B2B2C cafeteria operations platform. Institutions pay for software and operational visibility; vendors get simple ordering and business tools; diners get quick ordering and reliable pickup. Differentiation: transparent vendor economics, payment/settlement correctness, accurate availability, open data and accountable support.

## Read in order
1. [Vision and principles](strategy/vision.md)
2. [Ideal customers](strategy/icp.md)
3. [Voice of customer](research/voice-of-customer.md)
4. [Positioning](strategy/positioning.md)
5. [Business model](strategy/business-model.md)
6. [PRD](product/product-requirements.md)
7. [Architecture](engineering/architecture.md)
8. [Payments and ledger](engineering/payments-and-ledger.md)
9. [GTM](gtm/gtm-strategy.md)
10. [90-day pilot](gtm/90-day-pilot.md)

## Proposed defaults (all hypotheses)
| Topic | Default | Status |
|---|---|---|
| First customer | One campus/workplace site, 3–5 outlets | Validate |
| Product surfaces | Customer PWA + vendor PWA + admin web | Proposed |
| Payments | Direct-to-vendor where suitable | PSP/legal approval required |
| Monetisation | Institution SaaS first; optional vendor tier | Test with buyers |
| Architecture | Modular monolith + PostgreSQL | Proposed |
| Brand | CanteenOS | Name not cleared |

## Unknowns to resolve
First design partner; actual site ordering/payment/settlement flow; vendor margin and willingness to pay; appropriate PSP and merchant model; GST/PA treatment; existing POS/hardware integration needs.

## Contribution
Read `AGENTS.md`, choose one validated problem, add acceptance criteria, make a small change, run checks and update docs. Use `docs/templates/`.
