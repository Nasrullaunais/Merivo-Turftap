# T66 One press, one action

Status: done · Stories: `BKG-02`, `BKG-04`, `PAY-02`, `SIG-03` · Depends on: none · Decision: **D-109**

## Goal
A quick double tap sends one request, not two. Today a second tap on Confirm tells the customer their own booking was taken, and the same happens on walk-in Book, Add staff and Send receipt.

## Read first
- `docs/architecture/frontend.md`, `packages/ui`.

## Build
- The shared button in `@turftap/ui` ignores presses while its action is running, from the first press (not after the next render), with a small spinner.
- Every button that sends a change in the portal and the console uses it.

## Done when
- A failing test first: two presses in a row send one request.
- `bun run check` passes, and the user approved the look running locally.
