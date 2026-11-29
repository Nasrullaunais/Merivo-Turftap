# T52 History in the API and the console

Status: done · Stories: `HIS-02`, `HIS-03` · Depends on: T51

## Goal
Staff see a record's History on its page; Owners and Managers see the whole tenant's History.

## Read first
- `docs/spec/history-and-summaries.md` (`HIS-02`, `HIS-03`), `docs/architecture/console-design.md`, `docs/architecture/tenancy.md`.

## Build
- `history` resource: list only, newest first. Filters: `subjectType` with `subjectId`, `venueId`, `userId`, `action`, `from`, `to`.
- With a subject: allowed when the caller can `get` that record. The service asks the record's own service, so venue limits and roles apply as they do there.
- Without a subject: permission `history:read`, held by Owners and Managers. Venue-limited callers get only entries whose `venueId` is theirs, filtered in SQL; tenant-wide entries (`venueId` null) are for unlimited callers only.
- Each entry carries who did it as a display name (staff or customer name, "Assistant", "TurfTap"), worked out when read, never stored.
- Console: a History timeline on booking, payment (receipt) and membership pages; a History page in the sidebar for Owners and Managers, with the filters above. Follow `console-design.md`; get the user's OK on the look before calling it done.

## Done when
- Route tests: each role, venue limits, tenant isolation, subject access follows the subject's own rules.
- Component tests for the timeline and the list; `bun run check` and `bun run e2e` pass.
