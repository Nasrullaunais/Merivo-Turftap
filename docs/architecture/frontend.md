# Frontend

Two React apps share one setup, copied from GenexoAI's gen-ui v2:

| App | For | Address |
|---|---|---|
| `apps/portal` | Customers. Phone-first, light, mostly public pages. | `<tenant>.turftap.lk` |
| `apps/console` | Staff and Platform Admins. Calendars, tables, queues. | `console.turftap.lk` |

**Stack:** React 19, Vite, TanStack Router (file routes), TanStack Query, HeroUI v3, Tailwind 4, Vitest + Testing Library, Playwright + axe for a few end-to-end journeys.

## Folder layout (same in both apps)

```
src/
├── routes/        # TanStack file routes, only layout and wiring
├── features/      # one folder per area: bookings, calendar, receipts, members, venues, settings
├── components/    # shared inside this app
├── layout/        # shell, sidebar, top bar, mobile nav
├── lib/           # api, auth, tenant, forms, format
├── config/        # nav items, route permissions, brand
├── i18n/          # text catalogs: i18n/en/<area>.ts
└── test/          # test helpers
```

Code shared by **both** apps goes in `packages/ui` (theme, components, `ApiError` and `createQueryClient`) or `packages/contract` (API types and generated client).

## Rules (checked by `src/architecture.test.ts`)

- A feature never imports another feature. Shared code moves to `components/`, `lib/` or `packages/ui`.
- `lib/` imports nothing from `features/`, `layout/`, `routes/` or `components/`.
- `components/` imports nothing from `features/`.
- No circular imports.
- Only `lib/auth` imports `oidc-client-ts`. Only `lib/api` imports the client instance (`@turftap/contract/client/client`) to set the tenant header and turn failures into `ApiError`. Features use the generated query helpers (`@turftap/contract/client/react-query`).
- Hooks live in `useX.ts` files. Contexts live in `*-context.ts` files. Component files export only components.
- App code never imports from `test/`.
- The two apps never import each other.

## Data and errors

- All server data goes through TanStack Query hooks in `features/<area>/`, built from the generated helpers: `useQuery({ ...listVenuesOptions(), select: (reply) => reply.data.content })`. Components never call `fetch` directly.
- Live updates: `useLiveUpdates()` in `lib/live-updates/` is mounted once in the tenant layout. It opens `GET /v1/events` through the generated client, so the sign-in and tenant headers go along, and on each event invalidates the matching queries (`booking.changed` → `listBookings`, `getBooking`, `listAvailability`). After a drop it waits 5 seconds, refetches all of them and reconnects. A reconnect refused with 401 or 403 stops it: the console fetches `/v1/me` again (a 401 signs out as usual) and opens `/no-access?lost=<tenant name>` (`SIG-04`). Screens need no code of their own for this.
- A mutation that makes several calls in a row (upload a file, then attach it) calls the generated SDK functions from `@turftap/contract/client` inside its own `mutationFn`.
- A button that sends a change is `LoadingButton` from `packages/ui` (`PlainLoadingButton` where the screen styles its own buttons, as the portal does). Its `onPress` returns the request's promise (`mutateAsync`), and it ignores presses until that promise settles, so a double tap sends one request (D-109). Code that calls `mutateAsync` outside a button, such as a keyboard shortcut, catches the refusal itself.
- A failed request shows a toast from one place (`createQueryClient` in `packages/ui`), with the `traceId` as a reference. A page that shows the error itself passes `meta: { silent: true }`. Requests that failed with a 4xx are not retried.
- No reply at all (no connection, API down) reads "Can't reach TurfTap. Check your internet connection." in every toast, never the browser's own "Failed to fetch".
- Missing and broken pages (T67): each app's root route has a designed `notFoundComponent` and `errorComponent`, so no raw error or validation text ever shows. An id in the address is read with `idParam()` (`lib/routing/addressRecord.ts`), so `/venues/abc` is "not found". A record the API answers 404 for is "not found" too: the console's record pages load it in the route's `loader` (`loadRecord()`), the portal's pages check `isMissing()`; any other failed load opens the error page with **Try again** (`throwIfFailed()` in the portal). In the console both pages sit inside the shell (the tenant layout's own `notFoundComponent`, `errorComponent` and a catch-all `$` route), so the sidebar still leads on; before the shell opens they use the entry page.
- A part of a page whose list fails to load says so with **Try again** in its place, never its empty state ("All caught up", "Not open on this day").
- A 401 is handled once: `createQueryClient({ onUnauthorized })` in the app's `router.ts` signs out through `lib/auth` and goes back to sign-in.
- Tokens and the chosen tenant are kept in `sessionStorage`.
- The portal sends `X-Tenant-Slug` from its web address (`?tenant=demo` locally); the console sends `X-Tenant-Id` for the chosen tenant, except on `/v1/me`, which is about the person.

## Sign-in in the console

- Until the Auth0 tenant exists, `/sign-in` is a test form: it stores `fake:<phone>` as the token, which the API accepts only with `AUTH_PROVIDER=fake`.
- After sign-in, `/v1/me` decides where the user goes (`SIG-02`): one tenant opens straight away, several go to `/choose-tenant`, none go to `/no-access`. A Platform Admin with no tenant still opens the console.
- Switching tenant drops all cached data, because cached replies belong to the old tenant.
- Menu items, search and route guards all read one permission list: `config/routePermissions.ts`.

## Sign-in in the portal

- Customers browse without signing in. A page that needs the customer (`/book`, `/bookings/$bookingId`) sends them to `/sign-in?back=<that page>`, and they return there afterwards. `back` is only ever a page of the portal.
- Until Auth0 exists (T42) it is the same test form as the console: `fake:<phone>` in `sessionStorage`.
- After the phone, `GET /v1/customers` returns the customer's own record at this tenant. None yet: they are asked for their name once and `POST /v1/customers` creates it (`POR-03`). Someone who booked through the Assistant already has a record, so they go straight back.
- `useMyCustomer()` in `lib/customer/` is how any page reads that record.
- A 401 signs out, drops cached data and opens `/sign-in`, which returns to the page they were on.

## Text and look

- Every piece of text lives in `i18n/en/<area>.ts`. Sinhala and Tamil are added later as `si` and `ta` with `satisfies Catalog<typeof en>`, so a missing key fails the type check.
- Sentences built from pieces are one catalog function, so other languages can reorder words.
- Money uses `formatMoney` from `packages/ui`. Dates and times are shown in the venue's time zone, never the browser's: the catalog function formats them with `Intl.DateTimeFormat({ timeZone })`.
- A time staff type ("10:00 on 25 Dec") means the venue's clock. `instantInZone(date, time, venue.timeZone)` from `packages/ui` turns it into the instant the API wants, and `onVenueClock(instant, timeZone)` gives the date and minute the venue's clock shows. Both apps' tests run in `America/New_York`, so using the browser's time zone by mistake fails them.
- The Customer Portal's look is in [portal-design.md](portal-design.md). It shares the console's tokens and motion from `packages/ui/src/theme.css`.
- The Staff Console's look, motion and loading rules are in [console-design.md](console-design.md): neutral backgrounds, teal accent, a hue per kind of thing and a tone per state. Booking states always show colour **and** an icon: waiting for payment, waiting for check, confirmed, blocked.
- Icons come from `lucide-react` only.
- WCAG AA contrast (4.5:1). The end-to-end tests run axe to check it.
- Words in separate `<span>`s inside one button or link need a `{" "}` between them. Flex and grid layouts show the gap, but the text a screen reader reads would run together ("6:00 AMLKR 4,500"). An `aria-label` must contain the words shown, in the same order.
- Pages over about 300 lines are split: a hook owns the data and state, and small components own each section.
