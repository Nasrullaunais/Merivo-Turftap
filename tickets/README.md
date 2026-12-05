# Tickets

The rest of TurfTap v1, broken into tickets. Each ticket is sized so one agent can finish it in one session (about 250k tokens of context): one story or one slice of a story, like the existing `VEN-07` commit.

## How to use

- Pick the lowest-numbered ticket whose **Depends on** tickets are all `done`.
- Read the ticket, then the docs it lists under **Read first**. `AGENTS.md` always applies.
- One ticket = one branch = one pull request. Name the branch after the ticket (`t06-book-online`).
- When it merges, set its status to `done` here and in the ticket file.
- Open decisions are marked **D-xx** in tickets and listed below. Don't build past an open decision: settle it with the user first, then record the answer here and in the docs it changes.

Status: `todo`, `doing`, `done`, `blocked` (waiting on a decision or an outside setup).

## Already built

`SIG-01` to `SIG-06`, `VEN-01` to `VEN-07`. Still open from those: the real WhatsApp, SMS and Auth0 connections (T40, T41, T42). Only fakes exist for those today.

## Tickets

| # | Ticket | Stories | Depends on | Status |
|---|---|---|---|---|
| **A. Customers** |||||
| [T01](T01-customers-api.md) | Customers API | supports BKG-04, MEM-05, POR-03 | | done |
| [T02](T02-customer-and-assistant-callers.md) | Customer and Assistant callers on the API | POR-03, AST-05 | T01 | done |
| **B. Messages** |||||
| [T03](T03-whatsapp-numbers-api.md) | WhatsApp numbers: link script and Assistant lookup | PLA-02 | | done |
| [T04](T04-notifications-module.md) | Notifications module | AST-07 | T01, T03 | done |
| **C. Bookings and payments (API)** |||||
| [T46](T46-venue-payment-settings-2.md) | Venue payment settings: Pay at Venue, 20-minute default, series payment days | VEN-03 | | done |
| [T48](T48-slot-length-and-start-interval.md) | Slot length and Start Interval per resource | VEN-04, VEN-05 | | done |
| [T05](T05-bookings-table-and-free-slots.md) | Bookings table and free slots | BKG-01 | T01, T48 | done |
| [T06](T06-book-online.md) | Book online, and expiry | BKG-02, BKG-03, PAY-01 | T02, T04, T05, T46 | done |
| [T07](T07-cancel-bookings.md) | Cancel bookings | BKG-06, BKG-07 | T06 | done |
| [T08](T08-closed-dates-and-blocks-vs-bookings.md) | Closed Dates and Blocked Times meet bookings | VEN-02, VEN-07 | T06 | done |
| [T09](T09-payments-cash-and-refunds.md) | Payments: cash and refunds | PAY-08, BKG-08 | T07 | done |
| [T10](T10-walk-in-booking-api.md) | Walk-in booking API | BKG-04 | T09 | done |
| [T11](T11-transfer-receipts.md) | Send a Transfer Receipt | PAY-02 | T09 | done |
| [T12](T12-ai-receipt-reading.md) | AI reads receipts, reused-receipt warning | PAY-03, PAY-06 | T11 | done |
| [T13](T13-accept-reject-receipts.md) | Accept or reject a receipt | PAY-04, PAY-05 | T12 | done |
| [T14](T14-live-updates-events.md) | Live updates (`events`) | BKG-05, PAY-07 (part) | T06 | done |
| [T15](T15-repeat-series-api.md) | Repeat series API | BKG-09 | T10 | done |
| [T16](T16-booking-reminders.md) | Booking reminders | BKG-10 | T10, T13 | done |
| [T49](T49-free-times-across-resources.md) | Free times across resources (one call for a venue or sport) | BKG-01, AST-01 | T05 | done |
| [T47](T47-series-payment-collection.md) | Ask for series payments before each booking | BKG-09 | T15, T13, T46 | blocked (OQ-01) |
| **D. Bookings and payments (Staff Console)** |||||
| [T17](T17-console-booking-calendar.md) | Booking calendar | BKG-05 | T14 | done |
| [T18](T18-console-walk-in.md) | Walk-in booking screen | BKG-04 | T10, T17 | done |
| [T19](T19-console-booking-details.md) | Booking details: cancel, cash, refund | BKG-07, PAY-08, BKG-08 | T17 | done |
| [T20](T20-console-receipt-checks.md) | Receipt check queue and screen | PAY-03 to PAY-07 | T13, T14 | done |
| [T21](T21-console-repeat-series.md) | Repeat series screen | BKG-09 | T15, T18 | done |
| **E. Memberships** |||||
| [T22](T22-membership-plans.md) | Membership Plans (API + console) | MEM-01 | | done |
| [T23](T23-memberships-api.md) | Memberships API: buy, sell, renew | MEM-02, MEM-03, MEM-04 | T13, T22 | done (OQ-03 refused for now) |
| [T24](T24-console-memberships.md) | Memberships screens in the console | MEM-03, PAY-04 | T23 | done |
| [T25](T25-check-ins.md) | Check-ins (API + console) | MEM-05 | T23 | done |
| [T26](T26-membership-end-and-reminders.md) | Memberships end, and reminders | MEM-06 | T23 | done |
| **F. Customer Portal** |||||
| [T27](T27-portal-shell.md) | Portal shell, unknown address, phone layout | POR-01, POR-05 | | done |
| [T28](T28-portal-browse.md) | Browse venues, resources and free slots | POR-02, BKG-01 | T05, T27 | done |
| [T29](T29-portal-sign-in.md) | Portal sign-in and first-booking name | POR-03 | T02, T27 | done |
| [T30](T30-portal-book-and-pay.md) | Book, see how to pay, send receipt | BKG-02, PAY-01, PAY-02 | T11, T28, T29 | done |
| [T31](T31-portal-my-bookings.md) | My bookings and memberships | POR-04, BKG-06 | T30 | done |
| [T32](T32-portal-memberships.md) | Buy and renew a membership | MEM-02, MEM-04 | T23, T31 | done |
| **G. Platform admin** |||||
| [T33](T33-tenants-api.md) | Tenant scripts: create, turn off, list | PLA-01, PLA-03, PLA-04 | T04, T06 | done |
| **H. Assistant (n8n)** |||||
| [T35](T35-assistant-skeleton.md) | Assistant skeleton: tenant, customer, name, hand-over | AST-05, AST-06 | T02, T03 | done |
| [T36](T36-assistant-free-slots.md) | Ask about free slots and prices, with tappable choices | AST-01, AST-05 | T35, T49 | done |
| [T37](T37-assistant-book-and-cancel.md) | Book and cancel through chat | AST-02, AST-04 | T36, T07 | done |
| [T38](T38-assistant-receipts.md) | Send a receipt in chat | AST-03 | T37, T11, T23 | done |
| [T60](T60-assistant-on-demo-server.md) | The Assistant on the demo server | AST-01 to AST-06 | T38, T43 | doing |
| **I. Real services and launch** |||||
| [T39](T39-gemini-receipt-reader.md) | Gemini receipt reader adapter | PAY-03 | T12 | done |
| [T40](T40-whatsapp-cloud-adapter.md) | WhatsApp Cloud adapter | SIG-01, AST-07 | T04 | blocked (D-52: Meta business verification) |
| [T50](T50-staff-share-sign-in-link.md) | Owners pass on the sign-in link themselves | SIG-03, PLA-01 | T40 | done |
| [T41](T41-sms-adapter.md) | SMS adapter | SIG-01 | | blocked (D-15) |
| [T42](T42-auth0-in-frontends.md) | Auth0 sign-in in console and portal | SIG-01 | T29 | blocked (Auth0 tenant) |
| [T43](T43-production-deployment.md) | Production deployment | | | doing (pipeline done; go-live, on a second server, waits on the domain and T40–T42) |
| [T44](T44-backups.md) | Backups and restore drill | | T43 | todo |
| [T45](T45-end-to-end-tests.md) | End-to-end journeys (Playwright + axe) | POR-05 | T30, T20 | done |
| **J. History and summaries** |||||
| [T51](T51-history-recorded.md) | Record every change in History | HIS-01 | | done |
| [T52](T52-history-api-and-console.md) | History in the API and the console | HIS-02, HIS-03 | T51 | done |
| [T53](T53-summaries-api.md) | Summaries API | SUM-01 to SUM-04 | T51 | done |
| [T54](T54-summaries-console.md) | Summaries screen | SUM-01 to SUM-04 | T53 | todo |
| [T55](T55-history-names-the-record.md) | Each History entry names its record and opens it | HIS-03 | T52 | todo |
| **K. Today** |||||
| [T56](T56-console-today.md) | Today page | TOD-01 to TOD-04 | T53 | done |
| [T57](T57-console-quick-walk-in.md) | Quick walk-in from Today | TOD-02, TOD-03 | T56, T49 | done |
| [T58](T58-console-get-set-up.md) | Get set up | TOD-05 | T56 | done |
| [T59](T59-channels.md) | Channels | SUM-05 | T53, T56 | done |
| **L. Fixes from the QA review (2026-12-02)** |||||
| [T61](T61-receipt-swap.md) | The open receipt never swaps by itself | PAY-04, PAY-07 | | done |
| [T62](T62-amount-received.md) | Accept the amount really received | PAY-03, PAY-04 | T61 | done |
| [T63](T63-longest-online-booking.md) | Longest online booking, set per resource | BKG-02, VEN-04 | | done |
| [T64](T64-live-updates-access.md) | Live updates stop when access is gone | SIG-04, SIG-06 | | done |
| [T65](T65-staff-names.md) | Staff have names | SIG-03, HIS-01 | | done |
| [T66](T66-double-press-guard.md) | One press, one action | BKG-02, BKG-04 | | done |
| [T67](T67-error-pages-and-screen-bugs.md) | Error pages and small screen bugs | POR-05, PAY-07 | T66 | done |
| [T68](T68-go-live-safety.md) | Go-live safety: limits, faster free slots, headers | BKG-01 | | done |
| [T69](T69-tenant-checked-links.md) | The database refuses links between tenants | | | done |
| [T70](T70-opening-hours-stretches.md) | Opening hours as open stretches, late into the night | VEN-01, BKG-01 | T68 | done |
| [T71](T71-move-a-booking.md) | Staff move a booking; ended bookings stay put | BKG-07, BKG-11 | T70 | done |

## Open decisions

Settled in a grilling session with the user. Each answer is written here, then into the ticket and the doc it changes.

| # | Question | Recommended | Answer |
|---|---|---|---|
| D-01 | Commit `tickets/` to the repo, or keep it out of git? | Commit it | Yes, commit it |
| D-02 | Merge the 10 stacked `VEN` commits on `ven-06-photos` into `main` before starting T01? | Yes | Yes. Done 2026-11-23: `main` fast-forwarded to `6d0733c` (local only, no remote) |
| D-03 | After the bookings API: Customer Portal first, or Assistant first? | Portal first | Yes, portal first |
| D-04 | A tenant with no WhatsApp number linked: what happens to its customer messages? | Don't send; log a warning | Yes |
| D-05 | Where do slots start, and which price does a slot get when a Price Rule starts mid-slot? | Grid from opening time; price of the rule covering the slot's start | Bookings start only on the clock every 30 minutes (:00, :30), whatever the opening time. A booking that runs into a Price Rule pays each half hour at the price in force then (17:30–18:30 = half default + half evening) |
| D-06 | How far ahead can customers book? | 30 days, a constant | Yes, 30 days |
| D-07 | Limit on bookings waiting for payment per customer? | At most 3 per tenant | One booking waiting for payment per customer per tenant (only `AWAITING_PAYMENT` counts; walk-ins and memberships don't). An unpaid booking can be cancelled any time, also on WhatsApp |
| D-08 | Membership states: an unpaid one timing out vs one reaching its end date | `EXPIRED` = unpaid in time (like bookings); `ENDED` = end date passed | Yes |
| D-09 | Repeat series bookings: what payment state? | `CONFIRMED`, "pay later", like a walk-in | Created `CONFIRMED`. The Advance is asked for by WhatsApp N days before each booking (venue setting, default 2, 1 to 7); skipped at Pay at Venue venues. What happens if unpaid: open question OQ-01 |
| D-10 | Repeat series clashes inside the five-route API | `POST` replies 409 listing clashing dates; resend with `skipDates` | Yes |
| D-11 | Live updates: Server-Sent Events read with `fetch` (so the sign-in header goes along), or polling? | Server-Sent Events with `fetch`, one in-memory event bus | Yes |
| D-12 | What counts as a "recent" receipt date? | On or after the day the booking was made, and not in the future | Yes |
| D-13 | "Same image" check: exact file hash only? | Yes, SHA-256 of the bytes | Yes |
| D-14 | Is `turftap.lk` registered, and is its DNS on Cloudflare? | (a fact only you know) | Not bought yet. When bought, DNS goes on Cloudflare. T43 builds with the domain as a setting; only go-live waits. Until then the server uses `167-114-120-81.sslip.io` and shows "coming soon" (`SITE_MODE=hidden`) |
| D-15 | SMS vendor for login codes | Research Sri Lankan options in T41, you pick | Yes |
| D-16 | Storing receipts outside Sri Lanka, and backing them up: block development, or a launch checklist item? | Launch checklist item (T44) | Yes |
| D-17 | How to test the n8n workflow | API tests for what n8n calls, plus a written manual checklist per Assistant ticket | Yes |
| D-18 | Default Payment Time Limit: 20 minutes instead of 30? | Yes | Yes, for new venues; range stays 10 min to 24 h |
| D-19 | "On-site payment only" setting: what it does and where it lives | Venue setting; online bookings confirmed straight away | Yes. Named **Pay at Venue** in the glossary |
| D-20 | Slot lengths and start times | Multiples of 30 only | Each resource has a slot length (15, 30 or 60 minutes) and a **Start Interval** (bookings start every 15, 30 or 60 minutes), e.g. a 1-hour court starting every 30 minutes. Replaces the fixed 30-minute start times of D-05 |
| D-21 | Price Rule times | Only on :00 or :30 | Start and end on the resource's Start Interval |
| D-22 | Can staff change a customer's phone number, or only the name? | Both | Both. A phone another customer of the tenant already has is refused |
| D-23 | How does customer `search` match phone numbers? | Ignore spaces and dashes; a leading 0 counts as +94 | Yes: "077 123" finds +94771234567 |
| D-24 | Is a customer's name required? | Yes | Yes |
| D-25 | Platform Admin work (create and turn off tenants, link WhatsApp numbers, list tenants): Staff Console screens, or scripts on the server? | Scripts for v1 | Scripts for v1. T34 (screens) is dropped, and T03 and T33 build scripts instead of API resources. Only the Assistant's number lookup stays in the API. Screens can come later if the number of tenants grows |
| D-26 | How does the 409 for a clashing Repeat Series list the dates? | Reuse `errors` with one item per date | A new optional `clashingDates` field on error replies, so the dates aren't hidden in `message` |
| D-27 | What does the customer get when staff cancel the rest of a Repeat Series? | One new `series_cancelled` message | Yes: one message with the count and reason, not one per booking |
| D-28 | A month-long membership starting on the 29th, 30th or 31st: when does it end if next month has no such date? | That month's last day | Yes: 31 Jan + 1 month ends 28 Feb; otherwise the day before the same date (15 Jan → 14 Feb) |
| D-29 | Check-in for an active membership sold with "pay later" that still has a Balance | Let in, ask for the cash | Refused until paid; the check-in card offers **Take cash** |
| D-30 | Can one membership be checked in more than once a day? | Once a day | Up to the venue: a venue setting, on (many a day) by default |
| D-31 | Can a mistaken check-in be undone? | No undo for now | Yes, for 5 minutes, by anyone who can check in |
| D-32 | Memberships are only for gyms. How does the app know which venue has one? | A "has a gym" switch on the venue, changed by the Owner | Yes, the switch (`VEN-08`). A separate "area" inside a venue (gym, pool) was left for later, if a second kind of membership place is ever needed |
| D-33 | Which of the customer's other memberships count as "already renewed" for the reminder? | Paid, or receipt sent | Any plan at the same venue that runs past this one's last day, active or waiting for its receipt check. One only waiting to be paid doesn't count, so the customer still gets the nudge |
| D-34 | A missed or retried reminder run | Mark each reminder sent | A "reminder sent" time on the membership. Each run reminds anything ending within the next 3 days not reminded yet, so a missed day catches up and nobody gets two |
| D-35 | When do reminders go out? | 09:00 Colombo time | 09:00. Ending memberships still happens at 00:05 |
| D-36 | Tell the customer when a membership has ended? | No, the reminder is enough | No |
| D-37 | How does the portal read the tenant's name without sign-in? | `GET /v1/tenant`, a public read with no id | Yes: a singleton about the caller's tenant, open without sign-in, replying `{ slug, name }` |
| D-38 | When does the portal learn a tenant is off? | In T27, for portal callers only | Now. Portal calls (with `X-Tenant-Slug`) to a tenant that is off get 403 `tt_plt_010`; an unknown address stays 404 `tt_plt_001`. The Assistant and staff change in T33 |
| D-39 | "Bookings this month" in the tenant list: which bookings? | Those starting this month, not expired or cancelled | Yes: start in the calendar month on Sri Lankan clocks; expired and cancelled ones left out |
| D-40 | Refuse slugs the server itself uses (`console`, `api`, …)? | Yes, a short list | Yes: `www`, `api`, `console`, `chat` (the demo chat emulator, T60), `admin`, `app`, `n8n`, `mail`, `status`, `help`, and 3 to 30 characters |
| D-41 | How does the console show staff that their tenant is off? | A banner on every page, plus the error on save | Yes. `/v1/me` sends `active` per tenant; the Assistant now gets 403 `tt_plt_010` too, like the portal |
| D-42 | There's no Meta locally: where do the Assistant's answers go, and how are they checked? | A pretend-Meta n8n workflow that keeps every answer | Yes, plus the GenexoAI chat emulator adapted to send Meta-shaped, signed messages and read the answers back (`tools/chat-emulator`). The Assistant answers Meta at once and sends separately, exactly as it will live |
| D-43 | How does the Assistant find free times across many courts? The API answered one resource per call, in UTC and cents | A helper inside n8n | In the API (T49): `GET /v1/availability` takes a venue, a sport or nothing besides the date, so the rules stay tested in one place and future helpers inside the platform can use it. n8n only turns times and prices into Sri Lankan wording |
| D-44 | A new number's first message: ask the name first, in English? | Answer and ask in the same reply | Yes: the AI answers, asks the name in the customer's language, and picks the name out of the next message. The fixed English name step from T35 goes |
| D-45 | Sinhala or Tamil typed in English letters: how to reply? | Mirror the customer | Yes: same language and same letters as the customer |
| D-46 | Tappable choices on WhatsApp | In T36 | Yes: up to 3 as buttons, 4 to 10 as a list, shown and tappable in the chat emulator |
| D-47 | Booking or cancelling in chat: how is the customer's "yes" recognised, given the AI may only read (ADR 0006)? | Tapping Yes, or a typed yes judged by a small separate AI check | Yes. The agent's tool only saves a Chat Offer; a later message confirms it by the Yes button or a typed yes that the small check reads as accepting exactly that Chat Offer. A fixed step then books or cancels, and the agent words what happened |
| D-48 | Where is "the price changed since it was shown" caught? | In the API | Yes: `POST /v1/bookings` takes an optional `price`; a different current price is refused with `tt_bkg_012` and nothing is booked |
| D-49 | A photo in chat while exactly one thing waits for payment: attach it at once, or ask "is this your receipt for …?" first? | Attach at once | No, ask first, with Yes and No. Attached at once, any photo stops the payment time limit, holds the slot until staff look, and blocks sending the right receipt meanwhile |
| D-50 | Bank apps often share receipts as PDF files: take those in chat too? | Yes, like photos | Yes: a JPG, PNG or PDF sent as a file counts, up to 5 MB, as on the portal |
| D-51 | Meta files "you now have access" WhatsApp messages (staff invite, new Owner welcome) under Marketing and rejected them as Utility twice. How do new staff hear about it? | Register them as Marketing | No WhatsApp message from TurfTap. After adding staff, the console offers to send the sign-in link from the Owner's own WhatsApp; the tenant script prints it for the first Owner (T50) |
| D-52 | Meta won't create the login-code template, and blocks every message to customers, until "Merivo's Business" passes Business Verification. Can Merivo pass it? | (a fact only you know) | Not yet: Merivo isn't registered. Real WhatsApp sending waits for the registration; until then login codes can only go by SMS (T41). Also needed: a payment method on the WhatsApp Business Account and a full business profile (legal name, country, website) |
| D-53 | When do the browser journeys (T45) run? They take minutes and need a browser | Their own `bun run e2e` and their own CI job | Yes: `bun run check` stays as fast as before, and a broken journey blocks the pull request |
| D-54 | Which database do the journeys use? | Their own, rebuilt every run | Yes: `turftap_e2e`, dropped, migrated and seeded at the start of each run |
| D-55 | At what widths do the console journeys run? | Phone and desktop | Yes: 390px and 1280px. The portal journey runs at 360px |
| D-56 | How strict is the accessibility check? | Any WCAG AA problem fails; fix what it finds now | Yes. Design changes go to the user first (D-57) |
| D-57 | Teal text on light teal (4.3:1) and grey text on a selected row (4.4:1) were under 4.5:1 | Darken the teal and the grey by 2% | Yes: `--accent` and `--muted` go from `oklch` lightness 0.52 to 0.50 |
| D-58 | What does History record? | Every change by anyone, including jobs and the Assistant | Yes, every change (2026-11-29) |
| D-59 | How is History stored? | One shared table like GenexoAI's, plus an action name and venue | Yes ([ADR 0013](../docs/adr/0013-history-in-one-locked-table.md)) |
| D-60 | How is History written? | One `record()` replacing `publish()`, in the change's transaction | Yes |
| D-61 | Who sees History? | Staff see records they can open; Owners and Managers also the whole tenant's; not customers | Yes |
| D-62 | How detailed is "who did it"? | Caller type, user or customer id, request id | Yes |
| D-63 | How long is History kept, and can it change? | Forever; the database refuses edits and deletes | Yes |
| D-64 | Personal fields in History | Recorded as "changed", without values | Yes |
| D-65 | What is it called? | History | Yes |
| D-66 | Which summaries first? | Money taken, bookings and fill | All four: money, bookings and fill, memberships, receipt checks |
| D-67 | How are summaries worked out? | On request, from a menu of measures declared in code | Yes |
| D-68 | Who sees summaries? | Owners and Managers | Yes |
| D-69 | Which day does a payment count on? | The day it was accepted; new `decidedAt`/`decidedBy` on payments | Yes |
| D-70 | What does "how full" mean? | Held time ÷ opening hours minus Closed Dates and Blocked Times | Yes |
| D-71 | How much to prepare for OpenTelemetry now? | Keep it separate; only the request id on History | Yes |
| D-72 | How is the work split? | Four tickets, API first (T51 to T54) | Yes |
| D-73 | Front Desk has no `history:read`, but must see the History of records they can open. How? | The History service checks the permission itself (`serviceChecksPermission` on `defineResource`) | Yes (2026-11-29, T52) |
| D-74 | Memberships have no page of their own. Where does their History show? | Pressing a membership card opens it in a window, with its History | Yes |
| D-75 | Who writes "who did it" ("Assistant", "TurfTap")? | The API sends the kind of person and their name; the console words the rest | Yes, so every word on screen can be translated |
| D-76 | The tenant's History list doesn't say which booking, payment or membership an entry is about. How? | Each entry shows a short label (customer, resource, time) and opens its record when pressed | Yes, as a follow-up ticket (T55), 2026-11-29 |
| D-77 | Which day does a booking count on in Summaries? | The day it's played (its start, on the venue's clock), so it lines up with how full | Yes (2026-11-29, T53) |
| D-78 | What do numbers about one moment (active and ending-soon memberships, receipts waiting) show when grouped by day, week or month? | Their value on the group's last day, or now for a group still running; groups that haven't started show 0 | Yes |
| D-79 | What is the Staff Console's first page? | "Today": what needs you, what's next, then how it's going | Yes (2026-11-30). First page after sign-in, first row of the sidebar, slate tile with a sun |
| D-80 | One page for every role, or one per role? | One page; parts hidden for roles that can't use them | Yes |
| D-81 | Which venues does Today cover? | All the person works at, with venue pills to narrow it, remembered | Yes |
| D-82 | Desk or phone? | Both from the start; on a phone Needs you comes first | Yes |
| D-83 | Does Today update live? | Yes, through `events` | Yes |
| D-84 | What is in Needs you? | Receipts to check, Balances to collect today, memberships with money owed; not unpaid bookings, which expire on their own | Yes, up to 3 items each, dealt with in place where an action exists |
| D-85 | Which shortcuts? | Walk-in booking, Check in, Sell a membership | Yes. Check in opens its page; selling opens over Today |
| D-86 | How does a walk-in start from Today, with no slot picked? | A window, one step at a time: type, length, soonest free time, customer, payment | Yes (T57) |
| D-87 | How does Now and next look? | A card per resource with now and next, grouped by venue | Yes. Free cards start a walk-in; closed venues show when they open and the next day's bookings |
| D-88 | Which week numbers? | Money taken, How full, Active memberships; this week against last, a bar per day, no chart library | Yes. Pressing one opens Summaries (T54) |
| D-89 | Where are Today's numbers worked out? | `/v1/summaries` (T53) for Owners and Managers; Front Desk gets counts from bookings and check-ins | Yes. Front Desk sees no "how full", so Summaries stays Owners and Managers only |
| D-90 | Bookings only know "online" or "walk-in". How do we tell the Portal from the Assistant? | Replace `source` with a Channel set from the caller, from a list in the contract that can grow | Yes, for memberships too. Old online bookings become Customer Portal (only demo data exists) (T59) |
| D-91 | How does "Where bookings came from" look? | A row per Channel: icon, count, teal share bar; no new colours | Yes |
| D-92 | What does a brand-new Owner see? | A Get set up card at the top | Yes. Opening hours and prices are required when adding a venue and a resource, so they aren't steps (T58) |
| D-93 | How does Today arrive? | Sections rise in order of importance; numbers count up once | Yes |
| D-94 | In what order is it built? | T53 merges, then T56, T57, T58, T59 | Yes |
| D-95 | Where do the Assistant and the demo run, and what happens to that server at go-live? | The VPS stays the dev and demo server for good, with the Assistant and pretend Meta behind the demo link; go-live is on a second server | Yes. New code reaches it by tags only. n8n moves to the latest stable (3.4.1) on both; its editor is reached by SSH tunnel only (T60) |
| D-96 | Someone else decides the receipt a staff member has open. What does their screen do? | Keep it, marked | Yes (2026-12-03): it stays, marked "Already accepted by …", and **Next receipt** replaces Accept and Reject (T61) |
| D-97 | After your own decision the next receipt slides in; a second tap could accept it unseen | Slide in, buttons wait | Yes: its buttons work after about 1 second (T61) |
| D-98 | A receipt for less than the amount due is accepted. What happens? | Confirm it; the rest is Balance | Yes. Staff enter the amount received (T62) |
| D-99 | When do staff see the amount box? | Only when the AI's amount differs or it couldn't read | Yes, filled in with what the AI read |
| D-100 | How much may staff enter? | Up to the full price | Yes. More than the price is refused; the venue settles extra money outside TurfTap |
| D-101 | Does the "confirmed" message mention a short payment? | Yes | Yes: what was received and what's left to pay at the venue |
| D-102 | How do staff get a name? | The Owner types it | Yes: required in Add staff, per business, changeable by the Owner; the new-business script asks the first Owner's. Unnamed staff show their phone (T65) |
| D-103 | Removed staff: how fast does access end? | Clear the cache at once | 5 minutes is fine for requests. The live-updates stream re-checks on the same schedule and closes; the console then shows "You no longer have access" (T64) |
| D-104 | Where does the online length limit come from? | Fixed per kind of resource | A setting per resource, **Longest online booking**: one slot to 6 hours, default 3 h courts, 2 h tables. Staff unlimited (T63) |
| D-105 | How are request limits counted? | Per person, in the API | Yes: per signed-in person, per customer phone for the Assistant, per address only when signed out (T68) |
| D-106 | Keep free-slot answers for a few seconds? | No cache | No cache (T68) |
| D-107 | Off-site backups now, or on the go-live server? | Now, to R2 | Wait for the go-live server (T44) |
| D-108 | Auth0 in this round? | Keep it as T42 | Yes, separate |
| D-109 | Double taps | One shared button | Yes (T66) |
| D-110 | Faint text | Darken just enough | Yes, shown to the user before and after (T67) |
| D-111 | Venues open past midnight, or with a break | Ask owners | Build it: open stretches per weekday, each may end up to 04:00 next morning; painted on a weekly grid; anything else is closed (T70) |
| D-112 | Which day does 00:30 belong to? | The night it started | The calendar date. A Closed Date closes that date only. A booking across midnight shows on both days, marked (T70) |
| D-113 | One transfer for several bookings? | Ask with OQ-01 | Never needed: one receipt per booking, series bookings too |
| D-114 | Linked courts (full court = two halves)? | Ask owners | Not needed |
| D-115 | Slot lengths beyond 15, 30, 60 minutes? | Leave as is | Leave as is |
| D-116 | Cancel a booking that already ended? | Owner only | Yes (T71) |
| D-117 | Moving a booking | Owners' list first | Build a staff-only move now: same kind and venue, same length, confirmed or unpaid, before it starts; price worked out again; reminder moves; no message (T71) |
| D-118 | Database-checked tenant links | Add now | Yes (T69) |
| D-119 | How do the browser journeys run under the security headers? | The server's Caddy in Docker | Yes: the built apps, served with `infra/web/app.caddy` (T68) |

## Open questions for venue owners

Business rules to confirm with real venue owners. A ticket that depends on one stays `blocked` for that part. When you have an answer, write it here, then move it into the spec.

| # | Question | Blocks | Answer |
|---|---|---|---|
| OQ-01 | A repeat series booking whose Advance wasn't paid in time: cancel it automatically and free the slot, or keep it, show "unpaid" on the calendar, and let staff decide? And by when must it be paid? | T47 | |
| OQ-02 | At a Pay at Venue venue nothing is paid online, so the one-booking limit doesn't apply. Should customers still be limited (for example to one or two upcoming bookings) to stop no-shows? | T06 (that rule only) | |
| OQ-03 | Memberships at a Pay at Venue venue: is a membership bought online active straight away and paid at the desk on the first visit, or can't it be bought online at all? | T23 (that rule only) | |
| OQ-04 | A booking made close to its start gets the full Payment Time Limit, so its pay-by time can fall after the game starts (booked 8:47 pm Friday for 8:00 pm Saturday, with a 24-hour limit). Should the pay-by time be cut to the start time, or to some time before it, such as an hour? Or should such late bookings be Pay at Venue only? | Nothing yet (today's rule stays) | |
| OQ-05 | The Owner can now change a venue's opening hours in the Staff Console. Bookings already made outside the new hours stay as they are, and nobody is told. Should the console list those bookings before saving (as closing a date does), refuse the change, or is keeping them fine? | Nothing yet (today's rule stays) | |
| OQ-06 | Should a booking the customer didn't turn up for be marked "no-show", and counted per customer? | Nothing yet | |
