# T56 Today page

Status: done · Stories: `TOD-01`, `TOD-02` (the shortcuts), `TOD-03`, `TOD-04` · Depends on: T53

## Goal
Staff land on a Today page that shows what needs them, who is playing now and next, and the day's and week's numbers.

## Read first
- `docs/spec/today.md`, `docs/architecture/console-design.md` (the Today pattern in §9), `docs/architecture/frontend.md`, `docs/spec/history-and-summaries.md` (`SUM-01` to `SUM-03`).

## Build
- The `/` route becomes Today; replace today's grid of section links. Add **Today** as the sidebar's first row: slate tile, `Sun` icon.
- Venue pills when the person works at more than one venue; remember the choice in `localStorage`.
- **Needs you** (`TOD-01`): receipts from the receipt checks list; Balances from today's bookings; memberships with a Balance from the memberships list. Up to 3 items per group with "+ N more". A Balance opens the booking details window (T19) over Today; a membership opens its window (D-74) with **Take cash** ready. "All clear" when empty.
- **Shortcuts** (`TOD-02`, first part): **Walk-in booking** goes to the calendar on today until T57 lands; **Check in** goes to `/check-ins`; **Sell a membership** opens the existing sell form over Today. Each only where the role and venues allow it.
- **Now and next** (`TOD-03`): from today's bookings (and the next open day's for closed venues) and the venues' opening hours. A free card goes to the calendar at that time until T57 lands.
- **Today so far** and **This week** (`TOD-04`): counts from today's bookings and check-ins; Owners and Managers also get `fill`, `moneyTaken` and `memberships` from `/v1/summaries` for this week and last week, grouped by day. Bars are plain elements, no chart library. Numbers link to Summaries once T54 exists; until then they don't press.
- Live updates through the existing `events` stream. New items land; finished ones fade out (`usePresence`).
- Arrival: sections rise in their order of importance; numbers count up once (the new count-up effect in §6.2).
- Route files compose the features; features don't import each other (frontend.md). Text in `i18n/en/today.ts`.

## Done when
- Component tests per role: Front Desk sees no money or week numbers; an Owner sees all; empty Needs you shows "All clear"; a closed venue shows when it opens.
- A browser journey: sign in lands on Today; pressing a Balance records cash and the row leaves.
- `bun run check` and `bun run e2e` pass, and the user approved the look running locally.
