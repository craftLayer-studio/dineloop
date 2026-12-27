# MVP Epics and Implementation Backlog

> Prioritise after validating the pilot site's workflow. Every story needs an owner, acceptance criteria, analytics, permission checks and failure states.

## Epic 0 — Tenant and identity foundation
- Organisation, campus, outlet and vendor records.
- User identity, membership, role grants and session lifecycle.
- Server-side tenant resolution and audit log.
- Invitation/onboarding flows and account recovery.

## Epic 1 — Catalogue and QR discovery
- QR/site context resolver.
- Outlet opening hours and service windows.
- Menu categories, item variants/modifiers and pricing snapshots.
- Item photos with rights/consent; sold-out/pause states.
- Menu publishing and version history.

## Epic 2 — Diner ordering
- Guest menu browsing where policy permits.
- Cart and server-side price calculation.
- Pickup location and estimate.
- Idempotent order creation.
- Order status and pickup token.
- Reorder/favourites after core flow works.

## Epic 3 — Vendor order station
- Incoming order queue and notifications.
- Accept/reject with reason and ETA.
- KOT view/print output.
- Preparing/ready/collected actions.
- Outlet pause, capacity and item quantity controls.
- Shift handover and staff permissions.

## Epic 4 — Payment and financial integrity
- PSP account and merchant model approval.
- Sandbox payment intent and signed webhook inbox.
- Pending/unknown resolution and provider status lookup.
- Refund request/approval/provider response.
- Append-only double-entry ledger.
- Provider settlement import and exception handling.
- Vendor/institution itemised statements.
- No production launch until provider/legal/CA gate is signed.

## Epic 5 — Institution admin
- Site/outlet/vendor management.
- Staff/role assignments.
- Daily and monthly reports.
- Complaint/escalation view.
- Document expiry and audit checklist.
- CSV exports with access log.

## Epic 6 — Support and operations console
- Search by safe order/payment references.
- Event timeline and correlation IDs.
- Ticket ownership, priority and SLA.
- Reconciliation exception queue.
- Refund approval audit.
- Incident status and communications.

## Epic 7 — Pilot reliability
- Offline/stale-data indicators for vendor devices.
- Queue backpressure and outlet capacity.
- Retry, dead-letter and replay workflow.
- Monitoring, alerting and incident runbooks.
- Peak-hour load and recovery tests.

## Release order
Identity/site foundation → catalogue/QR → vendor queue → diner order flow → sandbox payments/ledger → admin/support → controlled pilot. Do not begin advanced analytics or AI until the base data is trusted.
