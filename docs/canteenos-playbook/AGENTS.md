# Agent Operating Contract

Mandatory context for every coding, research, design, operations or marketing agent.

## Mission
Build a reliable, vendor-friendly, institution-ready cafeteria operating product. Optimise for verified value, money correctness, food availability, privacy and maintainability—not feature count.

## Read before acting
- Every task: `README.md`, `docs/00-START-HERE.md`, this file.
- Product/UX: `docs/product/` and `docs/strategy/positioning.md`.
- Payments: `docs/engineering/payments-and-ledger.md`, `docs/operations/settlement-reconciliation.md`, `docs/governance/india-compliance-checklist.md`.
- GTM: `docs/gtm/` and `docs/metrics/metrics-and-experiments.md`.
- Security/release: `docs/engineering/security-privacy.md`, `reliability.md`, `deployment.md`.

## Non-negotiables
1. Evidence over invention. Label facts, hypotheses, assumptions and recommendations separately.
2. Never treat a browser redirect as proof of payment. Verify provider-side status/webhooks.
3. Use idempotency, append-only ledger entries, reconciliation and explicit refund flows.
4. Do not implement pooled funds, escrow, stored-value wallets or marketplace split settlement without approved PSP/legal/accounting design.
5. Enforce tenant and role access on the server; never trust client-supplied tenant IDs.
6. Never log secrets, OTPs, payment credentials, card data, UPI PINs or full bank details.
7. Do not imply FSSAI certification or verified hygiene unless valid evidence supports the exact claim.
8. Provide loading, empty, error, retry, offline and permission-denied states. Feedback must never block future ordering.
9. Do not claim a feature shipped, test passed or deployment succeeded without evidence.
10. Update docs when behaviour, data, API, money, fees or operating procedures change.

## Workflow
1. Identify affected actor and real problem.
2. Read relevant docs and inspect implementation.
3. State assumptions and compliance boundaries.
4. Propose the smallest complete change.
5. Implement with tests and telemetry.
6. Run relevant checks; report exactly what ran.
7. Update documentation and ADR for material decisions.
8. Summarise outcome, files, evidence, tests, risks and next action.

## Definition of ready
Actor, problem, outcome, scope, acceptance criteria, analytics, failure states, permissions/privacy impact and owner are defined.

## Definition of done
Acceptance criteria met; success and failure tests added; tenant/security/money controls reviewed; safe logs and useful metrics; docs updated; limitations stated honestly.

## Research protocol
For current prices, payment rails, app reviews, competitor capabilities, law or platform policy, verify fresh sources. Prefer primary sources and dated evidence. Record URL, access date, claim, evidence label and confidence in `docs/research/source-register.md`. Public reviews are anecdotes, not prevalence data.

## Default principles
Institution-funded before vendor-taxed; direct vendor settlement where appropriate; transparent optional monetisation; QR/PWA first; modular monolith before microservices; immutable money events; responsive human support; open exports and clear exit paths.

## Required agent report
**Outcome · Files changed · Evidence/assumptions · Tests run · Risks/limitations · Next action.**
