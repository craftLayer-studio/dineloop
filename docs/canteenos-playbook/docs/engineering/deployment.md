# Deployment and Release Management

## Environments
Local with synthetic data; shared development; staging with PSP sandbox/test messaging; production with isolated credentials, DB, queues and storage. Never copy production personal/payment data into development.

## Configuration
`.env.example` contains names/descriptions only. Never commit real values. Validate required config at startup and use separate provider accounts per environment.

## Release sequence
PR/review → CI (typecheck/lint/tests/security) → migration review and backup → staging deploy → E2E/sandbox → staged/flagged production deploy → synthetic smoke transaction → monitor meal period → release notes.

## Rollback
Prefer code rollback and forward-compatible migrations. Do not blindly reverse migrations that affect financial data; use reviewed compensating migrations and restore decisions.

## Runtime choice
Cloudflare Workers/OpenNext may fit web/API, but validate ORM drivers, connections, background jobs, printing, WebSockets, provider SDK and region. A managed Node/Postgres runtime may be simpler at first. Decide based on compatibility, not preference.

## Backups
Set RPO/RTO with customers; test restore quarterly and after major schema changes, including object storage and key recovery.
