# T67 Error pages and small screen bugs

Status: todo · Stories: `POR-01`, `POR-05`, `BKG-01`, `PAY-07`, `HIS-03` · Depends on: T66 · Decision: **D-110**

## Goal
Both apps say clearly when something is missing or broken, and the small bugs from the review are gone.

## Read first
- `docs/architecture/frontend.md`, `docs/architecture/console-design.md`, the QA review (sections 9, Staff Console and Customer Portal).

## Build
- Designed not-found and error pages in both apps (`notFoundComponent`, `errorComponent` in `routes/__root.tsx`). A "not found" from the API opens the not-found page. No raw text or validation output on screen.
- Portal: a failed free-slots load says "Couldn't load times", with Try again, never "Not open on this day".
- Portal sign-in: after a mistake, fixing the number and pressing Continue once works (`sign-in/PhoneStep.tsx`).
- Portal My bookings: no sideways scroll at 375 px (`MineBand.tsx`).
- Console: a failed Receipt checks load shows an error, never "All caught up".
- Faint text: darken only the colours under 4.5:1, only as much as needed. Show the user before and after.

## Done when
- A failing test first for each bug.
- `bun run e2e` passes with its accessibility checks.
- `bun run check` passes, and the user approved the look running locally.
