# T68 Go-live safety: limits, faster free slots, headers

Status: done · Stories: `BKG-01` · Depends on: none · Decisions: **D-105**, **D-106**, **D-119**

## Goal
One person or script can't flood the API, the public free-slots lookup is fast, and the browser apps send security headers.

## Read first
- `docs/architecture/api.md`, `docs/architecture/deployment.md`, `apps/api/src/modules/bookings/availability.service.ts`, `infra/web/*.Caddyfile`.

## Build
- Request limits in the API, counted in memory (one API process, like live updates): per signed-in person; per customer phone for the Assistant; per address only when signed out. Too many: 429 with a clear error. Write the numbers in `api.md`.
- A small size limit on JSON request bodies. Uploads keep theirs.
- Free slots: bookings, blocks, Closed Dates and Price Rules for every resource loaded in one query each, not per resource. No cache.
- Security headers on the portal and console in the Caddy files: Content-Security-Policy (including `frame-ancestors`), HSTS, Referrer-Policy. Receipt and photo links from storage keep working.

## Done when
- Tests: the limit per kind of caller; the body limit; free slots answer the same as before in a fixed number of queries.
- `bun run e2e` passes with the headers on.
- `bun run check` passes.
