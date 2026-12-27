# System Architecture

## Decision
Start as a **modular monolith** with PostgreSQL. Separate domain modules, not deployment units. Extract services only when throughput, team ownership or isolation justifies it.

## Modules
Identity/access; organisation/site/outlet; catalogue/menu; ordering; payments/webhooks/refunds; ledger/settlement; subsidies (later); vendor operations/KOT/inventory; institution reports/compliance; support; notifications; analytics.

## Suggested stack (validate runtime compatibility)
- Next.js App Router + React + TypeScript for web/PWAs.
- Tailwind and an accessible component system.
- PostgreSQL system of record; Drizzle ORM or typed SQL-first equivalent.
- Managed queue for webhook processing, notifications and exports.
- Redis-compatible cache only where needed.
- Object storage for images/documents with signed access.
- Sentry/structured logging/OTel-compatible tracing.
- Cloudflare Workers/OpenNext or managed Node runtime; test payment SDKs, DB drivers, background jobs, printing and realtime before choosing.

## Logical flow
Client → authenticated API → domain service → Postgres transaction → transactional outbox → worker/queue → payment/notification/analytics. Verified payment webhooks enter a webhook inbox, are deduplicated and processed asynchronously.

## Multi-tenancy
Every record belongs to organisation and often site/outlet. Resolve membership server-side; never trust tenant ID from request body. PostgreSQL RLS can add defence but does not replace application authorization. Include tenant scope in cache keys and job payload validation.

## Resilience
Idempotent order/payment mutations; unique provider event IDs; transactional outbox; exponential backoff/dead-letter queue; provider status polling for unknown payments; rate limits/circuit breakers; tested backups.

## Architectural rule
No database queries or business workflows inside page components. Keep domain rules in backend modules/services; expose versioned APIs. All material changes are auditable.
