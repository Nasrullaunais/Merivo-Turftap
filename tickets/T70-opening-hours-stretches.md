# T70 Opening hours as open stretches, late into the night

Status: done · Stories: `VEN-01`, `VEN-05`, `BKG-01`, `BKG-05` · Depends on: T68 · Decisions: **D-111**, **D-112**

## Goal
A venue can open late (18:00 to 02:00) and take a break (08:00 to 12:00, 15:00 to 23:00). Today it has one opening and one closing time per weekday, and every booking ends by midnight.

## Read first
- `docs/spec/venues-and-resources.md`, `docs/spec/bookings.md`, `docs/architecture/console-design.md`, `apps/api/src/modules/bookings/availability.service.ts`, the opening hours table and screen.

## Build
- An ADR first: opening hours become open stretches per weekday; changes D-05 and D-20 where they assume one stretch. Update `GLOSSARY.md`.
- Each weekday has one or more open stretches. A stretch may end after midnight, up to 04:00 the next morning; that part is open on the next calendar day. Anything not covered is closed.
- The day is the calendar date (D-112): a Closed Date closes that date only, and Summaries count a booking on the day it starts (D-77).
- Free slots, booking and walk-ins allow bookings that cross midnight.
- Price Rules may also run past midnight, like opening hours.
- The Owner paints open hours on a weekly grid (tap or drag), with "copy to every day".
- The calendar and Today show a booking that crosses midnight on both days, marked "continues to 01:00" and "from Fri 23:00", both opening the same booking.
- The Assistant reads times through the API; check its wording of after-midnight times.

## Done when
- Service tests: late stretch, break, booking across midnight, Closed Date on either side, price across midnight.
- `bun run gen` output and the migration (read first) are committed.
- `bun run check` and `bun run e2e` pass, and the user approved the look running locally.

## Left for the Assistant
The Assistant was not changed here, because the `assistant-hardening` branch rewrites the same part of `assistant.json`. Fix these there:
- A stretch that opens only after midnight reads as "12:30 am" on the evening's weekday.
- "Friday 1 am" must look up Saturday's free slots.
