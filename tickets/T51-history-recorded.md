# T51 Record every change in History

Status: todo · Stories: `HIS-01` · Depends on: (none)

## Goal
Every change to a tenant's data writes one History entry, in the same transaction as the change. API only; nothing reads it yet (T52).

## Read first
- `docs/spec/history-and-summaries.md` (`HIS-01`), [ADR 0013](../docs/adr/0013-history-in-one-locked-table.md), glossary "History".
- `docs/architecture/api.md` (Live updates), `docs/architecture/backend.md`, `apps/api/src/modules/notifications/events.service.ts`.

## Build
- Module `apps/api/src/modules/history/` (area `his`). Table `history_entries`: `tenantId`, `venueId` (null for tenant-wide records such as staff), `subjectType`, `subjectId` (no foreign key, so deleted records keep their History), `action`, `changes` (jsonb: `{ field: [old, new] }`), `reason`, `actorType`, `userId`, `customerId`, `requestId`, `createdAt`. Indexes for (`tenantId`, `subjectType`, `subjectId`) and (`tenantId`, `createdAt`).
- Lock the table in the migration (`drizzle-kit generate --custom` for the SQL drizzle can't write): a trigger refuses `UPDATE` and `DELETE`. Test cleanup uses `TRUNCATE`, which the trigger doesn't block.
- `actorType`: `staff`, `customer`, `assistant`, `system`, `platform_admin`, and `provider` reserved for online payments. Jobs act as `system`.
- Action names are `<subject>.<what>`: `booking.created`, `booking.cancelled`, `booking.expired`, `payment.accepted`, `payment.rejected`, `venue.updated` and so on. The list and each action's shape live in `packages/contract/src/history.ts`.
- `historyService.record(auth, { action, subject, venueId, changes, reason })` replaces `publish()` in every service. It saves the entry, then sends the live event after commit, as `publish()` does today. Live event types stay as they are (`booking.changed`, …), worked out from the subject.
- A helper builds `changes` from the row before and after, keeping only the fields that changed. Fields marked personal next to their table (customer name and phone, staff phone) are saved as `{ field: "changed" }`, without values.
- Call `record()` from every write: bookings, Repeat Series, payments, memberships, check-ins, customers, venues, resources, Price Rules, Closed Dates, Blocked Times, photos, Membership Plans, staff, and the Platform Admin tenant and WhatsApp scripts.
- Architecture test: only `history.service.ts` may import `publish`.
- The request id comes from `currentRequestId()`. Jobs get one per run, as logs do.
- Update `docs/architecture/api.md` (Live updates) and `backend.md` (how a write records History).

## Done when
- A service test per module shows a change writes the right entry (action, changes, who), and a rolled-back change writes none.
- Tests: an `UPDATE` or `DELETE` on `history_entries` is refused; a phone change keeps no phone numbers; tenant A's change never names tenant B.
- `bun run check` passes.
