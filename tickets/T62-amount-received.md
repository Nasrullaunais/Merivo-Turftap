# T62 Accept the amount really received

Status: todo · Stories: `PAY-03`, `PAY-04` · Depends on: T61 · Decisions: **D-98**, **D-99**, **D-100**, **D-101**

## Goal
An accepted receipt records the money that really arrived, not always the amount due (`payments.service.ts`, `amount: payable.amountDue.amount`).

## Read first
- `docs/spec/payments.md` (`PAY-03`, `PAY-04`, `PAY-08`), `GLOSSARY.md` (Advance, Balance), `apps/api/src/modules/payments/payments.service.ts`, the receipt check screen in `apps/console/src/features/receipts/`.

## Build
- Accepting takes an optional `amount` with the status (`PATCH /v1/payments/:id`). Allowed: more than zero, and at most the full price minus what is already paid. More is refused with a new `tt_pay_NNN`.
- No amount sent: the amount due, as today.
- The console asks "How much was received?" only when the Receipt Reading's amount differs from the amount due, or the AI couldn't read it. The box starts with what the AI read.
- A short payment still confirms the booking or membership. The rest becomes the Balance.
- When less than the amount due was accepted, the "confirmed" WhatsApp message says what was received and what's left to pay at the venue.
- Memberships follow the same rule.
- History records the amount accepted.

## Done when
- Service tests: less, exact, full price, more than the price (refused); the Balance and the day's money taken match.
- Route tests: the field per role and caller.
- Docs: `PAY-04` in the spec, and the payments page if it describes accepting.
- `bun run check` passes, and the user approved the look running locally.
