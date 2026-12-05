# T64 Live updates stop when access is gone

Status: done · Stories: `SIG-04`, `SIG-06`, `BKG-05` · Depends on: none · Decision: **D-103**

## Goal
An open console stops getting live updates once the person is removed, or their role or venues change. Today the stream checks access only when it opens (`apps/api/src/lib/resource/define-stream.ts`). Removed staff keeping other access for up to 5 minutes is accepted (D-103).

## Read first
- `docs/architecture/api.md` (live updates), `docs/architecture/tenancy.md`, `apps/api/src/modules/platform/platform.service.ts` (`resolveCaller` and its cache), `apps/console/src/lib/live-updates/useLiveUpdates.ts`.

## Build
- The stream works out the caller again on the same 5-minute schedule as the access cache, and closes when the caller is refused or their role or venues differ from when it opened.
- When reconnecting is refused (401 or 403), the console stops retrying and shows a calm page: "You no longer have access to …", with Sign out, and Switch business when they work for another.

## Done when
- A failing test first: remove a staff member while their stream is open; the stream closes within the schedule (with a test clock).
- Tests: a venue change closes the stream; the console shows the page on a refused reconnect.
- `bun run check` passes, and the user approved the look running locally.
