# 0004: Email sign-in for teams, on-screen codes for the demo only

Date: 2026-12-28. Status: accepted.

## Context

The first version signed staff in with a phone number and a code. No SMS or WhatsApp provider is connected, so the code was shown on the screen. That is fine for a demo and unsafe for a real restaurant.

## Decision

- Real teams sign in with email and password through Neon Auth. Access comes from a membership in the database.
- The phone code works only for staff of a restaurant marked as a demo. `DEMO_OTP=off` turns it off.
- The two never mix. Signing in by email removes the demo cookie.
- Joining a team needs a proven email address, because an invitation gives access to a business.

## Consequences

- There is a safe way in without an SMS provider and its cost.
- Neon Auth stores the passwords, so we do not.
- Each team member needs an email address. Some waiters and cooks do not use one. A restaurant may be tempted to share one account, and then the activity log shows only that account.
- There is no two-step sign-in yet.
- We depend on Neon Auth for sign-in, for its emails and for its limits against guessing.

## Other options

- **Phone codes for everybody.** Suits Indian restaurant staff best. It needs a provider and, in India, a registered sender. This can be added later beside email.
- **A PIN on a shared tablet.** Common in restaurants. It would need a trusted device first. Not built.

More in [AUTHENTICATION-AUTHORIZATION.md](../AUTHENTICATION-AUTHORIZATION.md).
