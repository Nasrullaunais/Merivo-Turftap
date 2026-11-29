# T59 Channels

Status: done · Stories: `SUM-05` · Depends on: T53, T56

## Goal
Every booking and membership records its Channel, and Owners see where their bookings come from.

## Read first
- `GLOSSARY.md` (Channel), `docs/spec/history-and-summaries.md` (`SUM-05`), `docs/architecture/api.md`, `docs/architecture/tenancy.md`.

## Build
- Replace a booking's `source` (`ONLINE`, `WALK_IN`) with `channel`: `PORTAL`, `ASSISTANT`, `CONSOLE`, one list in the contract (`CHANNELS`). Rules that checked `WALK_IN` check `CONSOLE`.
- Memberships get the same `channel`.
- The service sets it from the caller (`AuthContext` actor: customer → `PORTAL`, assistant → `ASSISTANT`, staff → `CONSOLE`), never from the request.
- Migration: old `ONLINE` bookings become `PORTAL`, `WALK_IN` become `CONSOLE`; old memberships by how they were made. Only demo data exists.
- Summaries: group `bookings` and `memberships` by `channel`.
- Console: each Channel's icon and label in one look map. Today's **This week** gets **Where bookings came from**: a row per Channel with its icon, count and a teal bar of its share, counting this week's bookings so far that hold their time; a Channel with none shows at 0. A new Channel only needs its contract value, a migration line and its look.
- Update `bookings.md`, `payments.md` and any doc that says "source".

## Done when
- Service tests: a portal, Assistant and staff booking each get their Channel; a request can't set it; Summaries count by Channel.
- Component tests: each Channel's count and share on Today; a Channel with none at 0; Front Desk never sees the tile nor asks Summaries.
- `bun run check` passes, and the user approved the look running locally.
