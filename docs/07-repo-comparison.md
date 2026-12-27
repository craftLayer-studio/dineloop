# 07 — DineLoop vs CanteenOS playbook

Accessed 2026-12-27. Repositories compared:

- [craftLayer-studio/dineloop](https://github.com/craftLayer-studio/dineloop) (public, default branch `main`)
- [playlikemen/canteenos-platform-playbook](https://github.com/playlikemen/canteenos-platform-playbook) (private, default branch `main`)

## Verdict

The two repositories are **different products, different buyers, and different artefacts**. They share QR/PWA ordering, kitchen workflow, payments and India compliance themes. They are not duplicates, forks, or renamed copies of each other.

DineLoop is now the **main product home**. The playbook is copied into [`canteenos-playbook/`](canteenos-playbook/SOURCE.md) so cafeteria, campus and workplace work can reuse its operating, payments and GTM detail. DineLoop remains the brand, the restaurant guest-revenue product, and the GitHub repository that implementation should land in.

## Side-by-side

| Dimension | DineLoop | CanteenOS playbook |
|---|---|---|
| GitHub | `craftLayer-studio/dineloop` | `playlikemen/canteenos-platform-playbook` |
| Visibility | Public | Private |
| Default branch | `main` | `main` |
| What the repo contains today | Product docs only (01–06 plus this set). Ordering code lives in [tabletap](https://github.com/craftLayer-studio/tabletap) | Strategy, product, engineering, operations, GTM, metrics and templates. No application code |
| Working name | DineLoop | CanteenOS (name not cleared) |
| Buyer | Independent restaurant, cafe or bar owner | Institution: college, campus, workplace, food court admin |
| End user | Diner at a table | Student, employee, visitor at a counter or outlet |
| Supply side | One outlet kitchen | 3–20 vendor outlets inside one site |
| Money model | Flat per-outlet subscription, 0% dine-in commission | Institution SaaS first; optional vendor tier; commission only if contracted |
| North star | Repeat direct orders per outlet per month | Completed, correctly settled order with a satisfied diner and a vendor who understands the fees |
| Wedge | QR table order + KDS + consented diner CRM + WhatsApp | One institution, 3–5 existing outlets, settlement accuracy |
| Payments stance | UPI at table, split, tip; gateway later | Direct-to-vendor preferred; no pooled funds without PSP/legal/CA approval |
| Licence | PolyForm Noncommercial | No open-source licence granted in the original repo |

## What is shared

- QR or link opens a web menu; no diner app download.
- Menu, cart, order status, kitchen or vendor queue.
- India-first pricing and DPDP / WhatsApp consent rules.
- Multi-tenant thinking and a preference to sit beside existing POS rather than replace every vendor on day one.

## What must not be collapsed

| Keep in DineLoop restaurant mode | Keep from the playbook for cafeteria mode |
|---|---|
| Table QR, waiter app, floor map, split bill, tip | Institution admin, outlet directory, vendor onboarding |
| Guest CRM, Google review funnel, WhatsApp win-back | Subsidy and entitlement rules |
| Restaurant subscription ₹999 / ₹2,499 / ₹4,999 | Institution site pricing as a **hypothesis**, not a published list |
| Petpooja / aggregator escape pitch | HungerBox / SmartQ / GoKhana cafeteria pitch |

Do not rename DineLoop to CanteenOS. Do not replace restaurant pricing with institution SaaS hypotheses. Do not copy restaurant WhatsApp marketing as the first cafeteria wedge.

## How the copy is organised

| Path | Role |
|---|---|
| [`docs/01`–`06`](01-product-plan.md) | Original DineLoop restaurant plan |
| [`docs/08-gokhana-business-model.md`](08-gokhana-business-model.md) | GoKhana research |
| [`docs/09-cafeteria-integration.md`](09-cafeteria-integration.md) | What DineLoop will build first from GoKhana + the playbook |
| [`docs/canteenos-playbook/`](canteenos-playbook/README.md) | Full playbook snapshot |

Implementation starts from TableTap as the ordering module, then adds cafeteria surfaces documented in 09.
