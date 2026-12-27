# CanteenOS — Institutional Food Operations Platform

> Working name only; trademark, domain and company-name clearance is pending.
>
> Snapshot imported into DineLoop on 2026-12-27. See [SOURCE.md](SOURCE.md). DineLoop is the main product repository. This playbook remains the cafeteria operating handbook.

CanteenOS is a proposed vendor-friendly, institution-funded operating platform for campus and workplace food services. It connects diners, food vendors and institution operators through fast ordering, dependable fulfilment, transparent payments, auditable settlements and actionable operations data.

**North-star promise: Better food operations. Fairer economics.**

Original repository: [Playlikemen/canteenos-platform-playbook](https://github.com/Playlikemen/canteenos-platform-playbook) (private).

## Start here
- Humans: [`docs/00-START-HERE.md`](docs/00-START-HERE.md)
- Product: [`docs/product/product-requirements.md`](docs/product/product-requirements.md)
- Engineers: [`docs/engineering/architecture.md`](docs/engineering/architecture.md), [`docs/engineering/payments-and-ledger.md`](docs/engineering/payments-and-ledger.md)
- GTM: [`docs/gtm/gtm-strategy.md`](docs/gtm/gtm-strategy.md)
- Operators: [`docs/operations/vendor-onboarding.md`](docs/operations/vendor-onboarding.md)
- Agents: [`AGENTS.md`](AGENTS.md)
- DineLoop integration: [`../09-cafeteria-integration.md`](../09-cafeteria-integration.md)

## Repository map
| Area | Purpose |
|---|---|
| `docs/strategy/` | Vision, ICP, positioning, business model and unit economics |
| `docs/research/` | Voice of customer, competitive scan, evidence register |
| `docs/product/` | PRD, personas, journeys, roadmap, UX and events |
| `docs/engineering/` | Architecture, data, money, API, security, reliability and release |
| `docs/operations/` | Onboarding, food safety, support, settlements and incidents |
| `docs/gtm/` | Sales, vendor growth, launch, partnerships, content and CS |
| `docs/metrics/` | Metrics and experiment design |
| `docs/templates/` | Reusable research, decision and operating templates |

## Product thesis
1. Diners find what is actually available, order quickly and understand payment/refund status.
2. Vendors retain control of menu, price and payment relationship; every platform fee is visible.
3. Institutions receive reporting, policy controls, vendor oversight and auditable records without being forced to replace every vendor.
4. Operations teams can diagnose and resolve failures rather than asking people to retry blindly.

## Initial wedge
Start with one institution and 3–5 existing outlets, ideally a college/university, hostel food court or mid-sized workplace campus. Prove repeat usage, vendor value, settlement accuracy and reliability before pursuing multi-site enterprise contracts.

## Evidence and status
This is a strategy and implementation blueprint, not a claim that software is built, deployed, legally approved or validated with customers. Pricing, targets and product choices are hypotheses until tested. Public reviews are anecdotal, not representative research. Read [`docs/research/voice-of-customer.md`](docs/research/voice-of-customer.md).

## First milestone
Secure one design-partner institution and at least three vendors. Map the real order/payment flow, agree pilot terms, and test QR/PWA ordering before expanding scope.

## Governance
No production payment flow before provider approval, legal/CA review and reconciliation tests. Never commit credentials, personal data, customer exports or vendor bank details. No open-source licence is granted yet; see [`docs/governance/licensing-ip.md`](docs/governance/licensing-ip.md).
