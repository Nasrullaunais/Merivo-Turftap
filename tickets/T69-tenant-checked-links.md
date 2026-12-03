# T69 The database refuses links between tenants

Status: done · Stories: none · Depends on: none · Decision: **D-118**

## Goal
A second lock behind the code: the database itself refuses a row that points at another tenant's row, or at another venue's.

## Read first
- `docs/architecture/tenancy.md`, `docs/adr/0009-drizzle-migrations.md`, every `*.tables.ts`.

## Build
- A unique `(tenant_id, id)` on parent tables, and foreign keys on `(tenant_id, <parent>_id)` for every link inside a tenant.
- The same for the `venue_id` copies on bookings, payments, memberships, check-ins and repeat series, checked against their parent's venue.
- A short note in `tenancy.md`.

## Done when
- Tests that try to save a cross-tenant link straight into the database, and are refused.
- The migration (read first) is committed.
- `bun run check` passes.
