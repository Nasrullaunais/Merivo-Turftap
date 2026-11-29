# T53 Summaries API

Status: done · Stories: `SUM-01`, `SUM-02`, `SUM-03`, `SUM-04` · Depends on: T51

## Goal
Owners and Managers ask for any mix of summary numbers, grouped and over a period, from one read-only resource.

## Read first
- `docs/spec/history-and-summaries.md` (`SUM-*`), `docs/architecture/api.md` (Computed and special resources), `docs/architecture/payments.md`.

## Build
- Payments get `decidedAt` and `decidedBy`, set when a receipt is accepted or rejected and when cash or a refund is recorded. Only demo data exists, so older rows stay empty. Update `payments.md`.
- `summaries` resource: list only, computed like `availability`. Query: `measures` (one or more), `groupBy` (`day`, `week`, `month`, `venue`, and per measure `kind`, `status`, `resource`, `plan`, `staff`), `from`, `to` (venue-local dates, at most 13 months), `venueId`.
- The measures are a menu declared once, one entry each with its SQL and the groupings it allows: `moneyTaken`, `bookings`, `fill`, `memberships`, `receiptChecks`. Adding a measure is one entry plus its contract schema. Every entry runs through the same tenant and venue filter.
- Rules: money counts on `decidedAt` (`SUM-01`); fill is held time ÷ sellable time, reusing the opening-hours logic of `availability` (`SUM-02`); memberships "ending soon" is within 7 days (`SUM-03`).
- Permission `summaries:read`, held by Owners and Managers.
- Add `summaries` to the computed resources table in `api.md`.

## Done when
- Service tests per measure on real rows, including time zone edges (a payment at 11:30 pm counts on that venue-local day) and the refund sign.
- Route tests: Front Desk refused, venue limits, tenant isolation, a period over 13 months refused.
- `bun run check` passes.
