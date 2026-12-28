# 0001: Roles and plans are defined in code

Date: 2026-12-28. Status: accepted.

## Context

The product needs nine team roles and three plans. They could live in database tables that a customer edits, or in the source code.

## Decision

Roles and their permissions are a constant in `src/domain/roles.ts`. Plans, prices and features are a constant in `src/domain/plans.ts`. The database stores only the name of a person's role and of a business's plan.

The server checks them on every action. Hiding a button is never the only gate.

## Consequences

- One file shows what each role can do. Tests check it without a database.
- TypeScript refuses a permission or role that does not exist.
- A change is reviewed, tested and released like any other code.
- A customer cannot make their own role. If one asks for a special mix, we change the code for everybody or say no.
- A price change needs a release. An existing customer cannot keep an old price without new code.
- The database accepts any text as a role. Only the code protects it. An unknown role has no permissions.

## Other options

- **Tables for roles and permissions.** More flexible. It needs an editing screen, a cache, and care that nobody locks themselves out. No customer has asked for it.
- **Plans in a payment provider.** Useful once a provider is connected. None is.
