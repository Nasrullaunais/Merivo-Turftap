# T58 Get set up

Status: todo · Stories: `TOD-05` · Depends on: T56

## Goal
A new Owner sees the steps to a first booking at the top of Today, and each ticks itself off.

## Read first
- `docs/spec/today.md` (`TOD-05`), `docs/spec/venues-and-resources.md` (`VEN-01`, `VEN-03`, `VEN-04`), `docs/spec/sign-in-and-staff.md` (`SIG-03`).

## Build
- Steps worked out from data the Owner can already read: a venue exists; a resource exists; every active venue has a bank account or Pay at Venue; more than one staff member (optional).
- Each step: its kind's tile, done or not, and a button to where it's done. A step done since the last visit pops its tick.
- The card folds away when the required steps are done, and stays away (remembered per tenant).
- Owners only.

## Done when
- Component tests: a new tenant shows every step; a venue without bank details keeps step 3 open; all done hides the card.
- `bun run check` passes, and the user approved the look running locally.
