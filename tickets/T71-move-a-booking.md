# T71 Staff move a booking; ended bookings stay put

Status: done · Stories: `BKG-07`, new `BKG-11` · Depends on: T70 · Decisions: **D-116**, **D-117**

## Goal
"Can you move us to 8 pm?" takes one step, not cancel, refund, rebook and pay again. And a booking that already happened can't be cancelled by mistake.

## Read first
- `docs/spec/bookings.md`, `docs/architecture/api.md` (PATCH), `apps/api/src/modules/bookings/`.

## Build
- Write `BKG-11 Move a booking` in the spec first.
- Any staff member can move a confirmed or unpaid booking, before it starts, to a free time of the same length on any resource of the same kind at the same venue (`PATCH /v1/bookings/:id` with the new resource and start). One booking of a repeat series moves on its own.
- The price is worked out again for the new time. Higher: the difference joins the Balance. Lower, with more already paid: staff are offered "LKR … paid too much, record a refund?".
- The reminder moves to the new time. No message to the customer.
- History records the move.
- Once a booking has ended, only the Owner can cancel it. Others see why Cancel is gone.
- In the console: Move on the booking details, then step by step, like the walk-in.

## Done when
- Service tests: move clash refused, price up and down, ended booking refused, cancel after end per role, reminder moved.
- `bun run gen` output is committed.
- `bun run check` passes, and the user approved the look running locally.
