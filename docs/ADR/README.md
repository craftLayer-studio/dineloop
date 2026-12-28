# Architecture decision records

Short notes on choices that shape the product: what was decided, why, and what it costs. A record is not edited when the decision changes. A new record replaces it.

| # | Decision | Status |
| --- | --- | --- |
| [0001](0001-roles-and-plans-in-code.md) | Roles and plans are defined in code | Accepted |
| [0002](0002-row-level-security-by-role-switch.md) | Row-level security, by switching the database role in each transaction | Accepted |
| [0003](0003-manual-payment-confirmation.md) | Staff confirm every real payment | Accepted, until a gateway is connected |
| [0004](0004-email-sign-in-for-teams-demo-code-for-the-demo.md) | Email sign-in for teams, on-screen codes for the demo only | Accepted |
| [0005](0005-prebuilt-public-pages.md) | Public pages are built once and served as files | Accepted |
| [0006](0006-migrations-by-hand-before-a-release.md) | Migrations are run by hand before a release | Accepted |
| [0007](0007-polling.md) | Live screens ask again on a timer | Accepted for now |

All records are dated 2026-12-28 and describe this release.

## Writing a new one

Copy the headings of an existing record: Context, Decision, Consequences, Other options. Keep it to one page. Use the next number and add a row above.
