# T55 Each History entry names its record and opens it

Status: todo · Stories: `HIS-03` · Depends on: T52

## Goal
In the tenant's History list, each entry says which record it is about ("Nimal · Court 2 · Sat 4 pm"), and pressing it opens that record. Today an entry like "Booking cancelled by Ruwan: Rain" doesn't say which booking.

## Read first
- `docs/spec/history-and-summaries.md` (`HIS-03`), `docs/architecture/console-design.md`, `docs/architecture/frontend.md`, `docs/architecture/tenancy.md`.
- D-75 and D-76 in `tickets/README.md`.

## Build
- API: each entry in `GET /v1/history` carries `subject`, the facts needed to name its record. It's worked out when read, like `actorName`, and never stored, so it always shows the record as it is now.
- Facts, not words (D-75), so the console can translate them:
  - booking: customer name, resource name, start time, venue time zone
  - payment: customer name, amount and currency
  - membership: customer name, Membership Plan name
  - venue, resource, staff, customer, Membership Plan: its name
  - any other kind: whatever names it best, or `null` if nothing does
- One lookup per kind of record per page, not one per entry. Each lookup filters on `tenant_id` in the SQL.
- A deleted record gives `subject: null`. The console then shows only the kind ("A resource"), and the entry can't be pressed.
- Old and new values of personal fields stay "Changed, not shown". The label shows the current name, which these staff can already see on the record.
- Console, History page only (inside a record's window the label adds nothing):
  - Show the label under the action on every entry.
  - Bookings, payments and memberships can be pressed and open that record's window. Features can't import each other, so open them by link with a search parameter, as `receipt-checks?receipt=` already does: add `calendar?booking=` and `memberships?membership=`.
  - Going back returns to History with its filters kept.
  - Pressable entries look and react like the rest of the console (hover, press, focus).

## Done when
- Route tests: the right label facts for each kind of record; a deleted record gives `null`; tenant B's names never show for tenant A.
- Component tests: the label shows; pressing a booking, payment or membership opens its window; a deleted record's entry can't be pressed.
- `bun run check` and `bun run e2e` pass; the user has OK'd the look.
- `docs/architecture/api.md` and `console-design.md` describe the label and the links.
