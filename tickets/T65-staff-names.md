# T65 Staff have names

Status: todo · Stories: `SIG-03`, `SIG-04`, `HIS-01`, `PLA-01` · Depends on: none · Decision: **D-102**

## Goal
History and the staff list say who someone is. Today staff are added by phone only, so History shows "A staff member".

## Read first
- `docs/spec/sign-in-and-staff.md` (`SIG-03`, `SIG-04`), `docs/spec/history-and-summaries.md`, `apps/console/src/features/staff/AddStaffFlow.tsx`, `apps/api/src/modules/history/history-list.service.ts`.

## Build
- A name on the staff row, so each business names its own staff. It is required.
- A **Name** step in Add staff. The Owner can change a staff member's name later.
- The new-business script asks for the first Owner's name.
- History and the staff list use the staff row's name. Staff with none yet show their phone number, in the local format.

## Done when
- Tests: name required on create; rename by the Owner; History names the person, and falls back to the phone.
- `bun run gen` output and the migration (read first) are committed. Docs: spec and glossary if a term changes.
- `bun run check` passes, and the user approved the look running locally.
