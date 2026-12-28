# Privacy and security

What personal data DineLoop holds, how it is protected, and what is still missing. The public versions are the `/privacy` and `/security` pages.

This is a description of the software. It is not legal advice. Every part about the law is marked **Requires legal review**.

## Who is responsible for the data

A restaurant decides why it collects guest data. DineLoop stores and handles it for the restaurant. Under India's Digital Personal Data Protection Act (DPDP) that would make the restaurant the data fiduciary and DineLoop the data processor.

**Requires legal review:** this split of roles, the contract between DineLoop and a restaurant, the notice text shown to guests, and what applies when a business is both.

## What is stored

| Data | Whose | Where | Why |
| --- | --- | --- | --- |
| Email, name | Team member | Neon Auth and `app_users` | Sign-in and the team list |
| Password | Team member | Neon Auth only | Sign-in |
| Phone number, name if given | Guest who chose to share it | `customers` | Stamps, rewards and offers |
| Consent choices | The same guest | `consent_records` | To show who agreed to what, and when |
| Visits and stamps | The same guest | `customer_visits`, `loyalty_ledger` | Rewards |
| Rating and comment | Guest | `reviews` | Feedback to the owner |
| Email for a receipt, if given | Guest | `bills.receipt_email` | Meant for a receipt. **No receipt is sent today.** |
| Orders and bills | Not linked to a person unless they share a number | `orders`, `bills` | Service and accounts |
| Text of simulated messages, with the number | Guest | `outbox` | Shows what a campaign would send |
| Employee code, name, meal group | Campus member | `cafeteria_members` | Meal benefit |
| Who changed what | Team member | `audit_logs` | Accountability |

Not stored: card numbers, UPI PINs, bank passwords, and guests' UPI IDs. The app has no field for them.

A guest who only orders gives no personal data. There is no guest account and no guest cookie. The visit id is kept in the browser tab.

DineLoop's own tables hold no IP address in readable form. Rate limits store a hash. Cloudflare sees the address of every visitor, and Neon Auth may keep the address of a sign-in. What Neon Auth keeps was not checked.

## Who else handles the data

| Company | What it does | Place |
| --- | --- | --- |
| Cloudflare | Runs the app and carries the traffic. May count page views. | Worldwide network. The app code runs near Singapore. |
| Neon | Database and email sign-in | Singapore |

The data is stored outside India.

**Requires legal review:** storing Indian guests' data in Singapore, and the terms with Cloudflare and Neon.

## Consent

- A guest is asked for two things apart: messages about their visit, and offers. Both boxes start empty.
- Ordering and paying work without either.
- Each choice adds a row with the purpose, the notice version (`2026-11-v1`), the channel and the time. Rows are never changed. The latest one counts.
- Every offer carries a link that stops offers with one tap. Staff can record a withdrawal too.
- A campaign includes only people who agreed to offers.
- The Google review link is the same for every rating. Guests with a low rating are not kept away from it.

**The number is not proven.** A guest types it and nobody checks that it is theirs. Someone could type a friend's number and give consent for them. A first save on a known number cannot change the name or withdraw consent, but the stamp count and the consent state are still shown. A code sent to the phone would close this. It is not built.

**Requires legal review:** the notice text, whether this is valid consent under the DPDP Act, children's data, and the rules for commercial messages in India.

## Rights of a person

| Request | How it works today |
| --- | --- |
| See the data | By hand, on request |
| Correct it | By hand, on request |
| Stop offers | By the guest, with the link, or by staff |
| Delete it | By hand, on request by email. There is no button for it. |
| Take it along | Not built |

**Requires legal review:** the time allowed for an answer, a named contact for complaints, and what must be kept for tax even after a request to delete.

## How long data is kept

**Nothing is deleted automatically.** Data stays until someone deletes it by hand. When a plan ends, the data stays and guests can still order.

**Requires legal review:** how long each kind of data may and must be kept.

## If data leaks

There is no written notification process and no alarm that detects a leak. The first technical steps are in [RUNBOOK.md](RUNBOOK.md).

**Requires legal review:** who must be told, and how fast.

## Security controls

| Control | How it works | Code |
| --- | --- | --- |
| Tenant separation | Filters in code, and row-level security in the database | [MULTITENANCY.md](MULTITENANCY.md) |
| Permission check on every route | Role and outlet are read from the database each time | `src/server/session.ts` |
| Signed cookies | `HttpOnly`, `SameSite=Lax`, `Secure` in production | `src/server/session.ts` |
| Writes from other websites refused | `Sec-Fetch-Site`, then `Origin` | `src/middleware.ts`, `src/server/same-origin.ts` |
| Input checks | Size limit, type checks, then the business rules | `src/server/http.ts`, `src/server/parse.ts`, `src/domain` |
| SQL injection | Values are always sent as parameters | Drizzle |
| Script injection | React escapes text. A content security policy limits where scripts come from. | `next.config.ts` |
| Rate limits | Shared counters in the database | `src/server/rate-limit.ts` |
| Codes in links | 128 random bits. Invitation codes are stored as a hash. | `src/server/store/repo.ts` |
| Links with codes do not leak | No referrer is sent from table, counter, invitation and unsubscribe pages | `next.config.ts` |
| Prices | The server uses its own prices and works out every bill | `src/domain/bill.ts` |
| Payments | A guest's tap never marks real money as received | [ADR 0003](ADR/0003-manual-payment-confirmation.md) |
| History | The app's database role cannot change the activity log, consent, stamps, order events or subsidies | `drizzle/0006_row_level_security.sql` |
| Logs | Values of a failed query, which may hold phone numbers, are left out | `src/server/log.ts` |
| Report files | Text that a spreadsheet could run as a formula is made harmless | `src/server/report-csv.ts` |
| Errors | A fault shows "Something went wrong" and nothing about its cause | `src/server/http.ts` |
| Secrets | Kept as Worker and GitHub secrets, never in the code | [ENVIRONMENT-VARIABLES.md](ENVIRONMENT-VARIABLES.md) |

Headers on every page: Content-Security-Policy, Strict-Transport-Security (one year), X-Content-Type-Options, X-Frame-Options, Referrer-Policy and Permissions-Policy (camera, microphone, location and payment are off).

## Known gaps

| Gap | Effect |
| --- | --- |
| A campus order needs only an employee code | Someone could use a colleague's meal benefit. **Must be solved before a real campus uses it.** |
| A guest's number is not proven | See Consent above |
| A table code is a photo away | Anyone with a photo of the code can order at that table until the code is replaced. Staff confirm each order before it is cooked. |
| Table and opt-out codes are stored as they are | Someone who can read the database can use them |
| No two-step sign-in | A stolen password is enough |
| Email sign-in has no limit of our own | It depends on Neon Auth. Its limits were not tested. |
| Sessions on other devices may last up to 5 minutes after "sign out everywhere" | The sign-in library keeps a short copy. Removing a person from the team works at once. |
| The content security policy allows inline scripts | Next.js and the UI library need it. It weakens this one control. |
| The demo is open to everyone | Visitors can type anything into it. Phone numbers are masked, but names typed by visitors can be seen by others until the reset. |
| Campus changes are not in the activity log | No record of who changed a benefit |
| No audit by an outside party and no certification | Do not claim one |
| Third-party packages were not audited | Unknown risk |
| No uptime promise and no status page | Do not promise one |

The full list of findings, with what was fixed, is in [SAAS-AUDIT.md](SAAS-AUDIT.md).

## Reporting a problem

Write to `dineloop@craftlayer.store`. Do not put guest data in the message.

## Related documents

[AUTHENTICATION-AUTHORIZATION.md](AUTHENTICATION-AUTHORIZATION.md), [WHATSAPP-INTEGRATION.md](WHATSAPP-INTEGRATION.md), [BACKUP-RESTORE.md](BACKUP-RESTORE.md)
