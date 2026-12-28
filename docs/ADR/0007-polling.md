# 0007: Live screens ask again on a timer

Date: 2026-12-28. Status: accepted for now.

## Context

The kitchen must see a new order within seconds, and a guest must see that the food is ready. The server could push changes (WebSockets or server-sent events), or the screen could ask again and again.

## Decision

Screens ask again on a timer. One hook does it: `useLive` in `src/lib/live.ts`.

| Screens | Every |
| --- | --- |
| Guest, floor, kitchen, campus counter, campus queue, institution | 2.5 seconds |
| Owner dashboard | 5 seconds |
| Campaigns | 10 seconds |
| Customers, menu, loyalty | 15 seconds |

- The timer pauses while the tab is hidden.
- After a person's own action the screen asks at once.
- If the connection drops, the last data stays on the screen with the words "Connection lost. Retrying…".
- If the session has ended, the screen goes to the sign-in page.

There are no WebSockets and no server-sent events in the code.

## Consequences

- Simple. Every request is an ordinary one, with the same permission checks. Nothing needs to be repaired after a lost connection.
- A change shows up to 2.5 seconds late, plus the time of the request.
- Each open screen sends about 24 requests a minute, even when nothing changes. Cost and database load grow with the number of open screens.
- Each answer is a full view, not only the change. Heavy views (the dashboard and the campus queue) must be made lighter as history grows.
- A phone or tablet that locks its screen shows nothing new until it is opened. There is no push notification.

## When to look at this again

When the number of open screens makes the database busy, or when a restaurant needs a sound or alert on a locked phone.

## Other options

- **Server-sent events.** Fits one-way updates. On Workers it needs something that knows when a tenant's data changed.
- **WebSockets with Durable Objects.** Instant, and one object for each outlet is a natural fit. More code and another service.
