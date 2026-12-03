# T63 Longest online booking, set per resource

Status: done · Stories: `BKG-02`, `VEN-04`, `AST-02` · Depends on: none · Decision: **D-104**

## Goal
The server refuses online bookings longer than the resource allows. Today only the portal limits them (`apps/portal/src/features/slots/lengths.ts`), so a request sent straight to the API, or made by the Assistant, can book 6 hours.

## Read first
- `docs/spec/bookings.md` (`BKG-02`), `docs/spec/venues-and-resources.md` (`VEN-04`), `apps/api/src/modules/bookings/bookings.service.ts`, `packages/contract/src/resources.ts`.

## Build
- A new resource setting, **Longest online booking**, in minutes. Choices go from one slot to 6 hours, in steps of the resource's slot length, picked from a list, not typed. New resources start at 3 hours for courts and 2 hours for tables. The migration fills in existing resources the same way.
- `POST /v1/bookings` from a customer or the Assistant refuses anything longer with a new `tt_bkg_NNN`. Staff stay unlimited.
- The portal reads the setting instead of `lengths.ts`, which goes.
- The resource form gets the setting. Who can change it follows who can edit resources today.
- Add the term to `GLOSSARY.md` first.

## Done when
- Service tests: customer and Assistant refused past the limit, staff not; the limit follows the setting.
- `bun run gen` output and the migration (read first) are committed.
- `bun run check` passes, and the user approved the look running locally.
