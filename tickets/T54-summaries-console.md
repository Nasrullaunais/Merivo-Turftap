# T54 Summaries screen

Status: todo · Stories: `SUM-01`, `SUM-02`, `SUM-03`, `SUM-04` · Depends on: T53

## Goal
Owners and Managers see the tenant's numbers on one console page, picking the period and venue with a tap.

## Read first
- `docs/spec/history-and-summaries.md` (`SUM-*`), `docs/architecture/console-design.md`, `docs/architecture/frontend.md`.

## Build
- A Summaries page in the sidebar, for Owners and Managers only.
- Period by choice first (today, this week, this month, last month), with custom dates as the last option; venue picker for staff with more than one venue.
- One section per story, with summary tiles and a chart over time.
- **Open, ask the user before building:** which chart library (a new dependency).
- Follow `console-design.md`; get the user's OK on the look before calling it done.

## Done when
- Component tests for each section and the period picker; `bun run check` and `bun run e2e` pass.
