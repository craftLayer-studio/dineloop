# 09 — Cafeteria integration plan

DineLoop stays the product. Cafeteria mode is a second ICP on the same ordering, kitchen and payment core. Restaurant guest-revenue remains the default commercial motion documented in 01–06.

Sources: [08-gokhana-business-model.md](08-gokhana-business-model.md), [07-repo-comparison.md](07-repo-comparison.md), [canteenos-playbook](canteenos-playbook/docs/00-START-HERE.md). Research date 2026-12-27.

## Goal

Let one DineLoop tenant run either:

1. **Restaurant mode** — table QR, waiter, KDS, pay-at-table, diner CRM (existing plan).
2. **Cafeteria mode** — institution + multiple outlets, counter/QR order, pickup token, subsidy/entitlement, vendor queue, institution reports.

Metric this mode moves: **completed cafeteria orders per site per day**, then **institution renewal**.

## First slice (build now)

Build a working cafeteria slice on the TableTap ordering module. Do not start managed services, vending hardware, wallets, or commission billing.

| # | Capability | Actor | Why first | Metric |
|---|---|---|---|---|
| C1 | Tenant `mode`: `restaurant` \| `cafeteria` | Platform | Keeps one codebase, two journeys | Activation |
| C2 | Institution site with 1..n outlets | Institution admin | GoKhana and CanteenOS both start from multi-outlet sites | Activation |
| C3 | Outlet QR / link opens that outlet’s live menu | Diner | Same PWA idea as table QR, different context | Activation |
| C4 | Cart, place order, pickup token, status | Diner + vendor | Cafeteria fulfilment is collect, not table serve | Usage |
| C5 | Vendor queue: accept, preparing, ready, collected | Vendor staff | Peak reliability | Retention |
| C6 | Entitlement group: full subsidy, part subsidy, employee pays | Institution admin | GoKhana’s paid job | Revenue (institution value) |
| C7 | Checkout shows diner payable vs institution share | Diner | Makes the benefit visible | Activation |
| C8 | Institution day report: orders, subsidy spend, outlet mix | Institution admin | Buyer needs this to renew | Retention |
| C9 | Direct-to-vendor or pay-at-counter; no pooled wallet | Finance | Playbook money rule | Risk reduction |

Out of first slice: native apps, AI demand forecast, HSEQ audit workflow, pantry, events, vending, stored-value wallet, marketplace split settlement, city delivery.

## Pricing stance for cafeteria mode

Restaurant list prices in [05-pricing-and-revenue.md](05-pricing-and-revenue.md) stay unchanged.

Cafeteria prices are **hypotheses** until a design-partner institution is interviewed. Use the playbook ranges only as internal test bands:

- Pilot: free / low-cost, one site, 30 days.
- Institution SaaS test band: ₹4,999–₹24,999 per site per month (playbook hypothesis, not a quote).
- Vendor basic tools: ₹0. Optional vendor plus later.
- Default commission: **0%**. Any later fee must be contracted, itemised, and shown on the vendor statement.

Do not publish these bands on the restaurant pricing page.

## Data additions (on top of TableTap)

```
sites                 id, tenant_id, name, mode (cafeteria)
outlets               id, site_id, name, vendor_name, status, qr_token
entitlement_groups    id, site_id, name, kind (full|part|none), percent_covered, daily_cap_paise
members               id, site_id, employee_code, display_name, group_id, active
cafeteria_orders      id, outlet_id, member_id, pickup_token, status,
                      gross_paise, subsidy_paise, diner_payable_paise
subsidy_ledger        id, site_id, order_id, group_id, amount_paise, created_at
```

Rules:

- Restaurant `tables` / `table_sessions` stay for restaurant mode.
- Subsidy math is server-side, integer paise, append-only ledger.
- A member record is institution-scoped. Never reuse restaurant diner CRM rows across institutions.
- Payment success is provider-verified later; first slice may mark pay-at-counter as staff-confirmed.

## Surfaces

| Surface | Restaurant today | Cafeteria first slice |
|---|---|---|
| Diner | `/t/{table}` | `/c/{outletToken}` menu, cart, token, status |
| Vendor / kitchen | `/kitchen`, `/staff` | Outlet queue with pickup token |
| Buyer | `/owner` | `/institution` outlets, entitlements, day report |

## Build order after this doc set

1. Land this documentation on `main` (done as the docs commit).
2. Bring TableTap into DineLoop as `app/` so DineLoop is the main working repository.
3. Implement C1–C9 with tests around subsidy math and tenant isolation.
4. Keep restaurant flows green.

## Pilot gate (from the playbook, adapted)

One design-partner site, at least three outlets, pickup flow used at a real meal peak, subsidy totals reconcilable to the order list, institution yes/no on renewal. No live subsidy money until finance and the institution agree the settlement path.
