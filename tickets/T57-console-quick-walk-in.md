# T57 Quick walk-in from Today

Status: done · Stories: `TOD-02`, `TOD-03` (free cards) · Depends on: T56, T49

## Goal
A walk-in booking from Today in a few presses: type, length, the soonest free time, customer, payment.

## Read first
- `docs/spec/today.md` (`TOD-02`), `docs/spec/bookings.md` (`BKG-04`), `docs/architecture/console-design.md` (Today and Form patterns).

## Build
- A window with one step at a time, each answered step folding into a line that can be pressed to change it. Steps: type (skipped with one type), length, start time, customer, payment.
- Free start times come from `GET /v1/availability` across the venue or type (T49), soonest first, each naming its resource.
- Customer and payment steps reuse the walk-in form's parts from T18; it books through the same `POST /v1/bookings`.
- The Today shortcut and the free cards in Now and next open it; a free card starts at the customer step with its resource and time picked.
- Nothing free for that length: say so and offer a shorter one.

## Done when
- Component tests: a full booking in order; a free card skips to the customer; changing the length refreshes the times.
- `bun run check` passes, and the user approved the look running locally.
