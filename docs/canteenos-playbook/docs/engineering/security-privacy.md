# Security and Privacy Baseline

## Threat priorities
Cross-tenant leak; vendor staff access to another outlet; forged/replayed payment webhook; duplicate order/refund; OTP/account takeover; sensitive data in logs; malicious uploads; admin/support misuse; lost vendor device.

## Controls
- Server-side organisation/site/outlet authorization; least-privilege roles.
- MFA for institution/finance/platform admins where supported.
- Secure session cookies, CSRF protections, login/OTP/order rate limits.
- Verify webhook signature, timestamp and replay protection.
- Managed secret storage, rotation and scoped credentials.
- Encryption in transit/at rest; validated uploads and malware scanning as appropriate.
- Audit exports, refunds, permission changes and support elevation.
- Never log credentials, OTP, full bank details, PAN/CVV or UPI PIN.
- Dependency/secret scanning; backups and restore tests.

## Privacy programme
Map data, purposes, retention and processors. Collect only necessary data. Provide clear notice and grievance workflow. Define access/correction/deletion where required. Set retention. Execute processor agreements. Review current DPDP Act/rules/commencement and related requirements with Indian counsel before production; handle children/minors carefully in campus scenarios.

## Release gate
No unresolved critical/high security issue, tenant boundary gap, unsigned webhook, exposed secret or untested restore plan.
