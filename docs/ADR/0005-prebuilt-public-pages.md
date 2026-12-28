# 0005: Public pages are built once and served as files

Date: 2026-12-28. Status: accepted.

## Context

The public pages (home, features, pricing, security, contact and the legal pages) are the same for every visitor. Building them again for each request made the first visit slow, because the Worker had to start Next.js.

## Decision

- The build makes these pages once. They are stored with the other static files of the Worker (`open-next.config.ts`: the static assets cache).
- The Worker answers them from there without starting Next.js (`enableCacheInterception`).
- Nothing is refreshed on a timer. A new text needs a new release.
- Pages with restaurant data are never stored. They are built for each request and answered with `no-store`.

## Consequences

- Public pages do not need the database. They still open when the database is down.
- No extra storage service is needed for the cache.
- A change of a price or a legal text needs a deploy.
- The deploy must fill the cache. The workflows run `opennextjs-cloudflare populateCache remote` before the upload. If that step is skipped, the pages are not served from the files.
- Timed refresh of a page (`revalidate`) does not work with this cache. Do not use it.

## Other options

- **A cache in Cloudflare KV or R2.** Allows timed refresh. It adds a service to run and pay for, and no page needs it.
- **A separate website for the public pages.** Two projects to keep the same in look and price.
