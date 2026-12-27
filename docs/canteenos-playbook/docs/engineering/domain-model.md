# Domain Model and Data Boundaries

## Core entities
Organisation; Campus/Site; Building; Outlet; Vendor; User; Membership/RoleGrant; Contract/FeeSchedule; Menu/MenuItem/Modifier; Inventory; Order/OrderItem; Payment; Refund; LedgerAccount; LedgerTransaction/JournalLine; Settlement; Entitlement; ComplianceDocument; SupportTicket; AuditEvent.

## Rules
- Snapshot item name, price, modifiers and tax attributes on the order; menu edits never rewrite history.
- Store money in integer paise or exact decimal with ISO currency; never binary floating point.
- Use explicit states and controlled transitions.
- Provider IDs are external references, not business primary keys.
- Never store card PAN, CVV or UPI PIN.
- Preserve verified provider event reference and processing result, while redacting secrets.
- Audit price, stock, availability, fee, refund and permission changes.
- Archive business records; do not erase financial history.

## Constraints
Unique idempotency key per actor/tenant/action; unique provider webhook event ID per provider account; unique scoped membership; versioned fee schedule with non-overlapping effective periods; protected pickup token against replay.

## Authorization
Vendor owner sees own outlets/statements; staff sees assigned outlets; institution admin sees only its institution; finance role gets limited exports; support has least-privilege access and every elevation is audited.
