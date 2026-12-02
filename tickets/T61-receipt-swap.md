# T61 The open receipt never swaps by itself

Status: doing · Stories: `PAY-04`, `PAY-07` · Depends on: none · Decisions: **D-96**, **D-97**

## Goal
Staff can only accept or reject the receipt they are looking at. Today, when someone else decides the open receipt, a wide screen falls back to the next one (`ReceiptQueue.tsx`, `current = opened ?? shown[0]`), and Accept then approves a receipt nobody looked at.

## Read first
- `docs/spec/payments.md` (`PAY-04`, `PAY-07`), `docs/architecture/console-design.md`, `apps/console/src/features/receipts/ReceiptQueue.tsx`.

## Build
- When the open receipt leaves the waiting list because someone else decided it, keep the last copy on screen, marked "Already accepted by …" or "Already rejected by …". Accept and Reject give way to **Next receipt**. Nothing moves until the person presses it.
- The name comes from the payment's `decidedBy`. Until T65 lands, unnamed staff show their phone number.
- After the person's own decision the next receipt still slides in, but its Accept and Reject only work after about 1 second, and fade in as they do.

## Done when
- A failing test first: another staff member decides the open receipt through a live event, and the screen still shows that receipt, marked, with no Accept.
- A test: pressing Accept twice quickly after your own decision does not decide the next receipt.
- `bun run check` passes, and the user approved the look running locally.
