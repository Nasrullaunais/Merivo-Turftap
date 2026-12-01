# Staff Console design

How the Staff Console looks, moves and guides people, and how to build a screen that fits. Read it before touching anything under `apps/console/src`.

Status: written 2026-11-24. The shell, tokens, shared parts and every screen built so far follow it; the colour map in §3 is waiting for the user's approval on the running console.

The starting point is GenexoAI's gam-ui V2 (`genexoai/gam-ui`, branch `v2`, docs `design-language.md` and `v2-look-guide.md`). We take its sidebar, its neutral surfaces, its "hue says what, tone says how" colour rule and its motion vocabulary. The page's top row and the record header card come from gen-ui V2 (`genexoai/gen-ui`, `src/layout/Topbar.tsx`, `features/groups/page/GroupHeader.tsx`). We change the accent to teal, add colours for our own kinds of things, and stay light-only for now.

## 1. Principles

1. **The screen explains itself.** People learn the console from where things sit, what colour they are and how they move, not from sentences. If a screen needs a paragraph to be understood, change the screen.
2. **Colour always means something.** Every colour is either *what kind of thing* (hue, §3.2) or *how it is doing* (tone, §3.3). A colour doing neither is removed.
3. **Every press gets an answer.** A press shows something at once: a pressed look, a spinner, a fill, a flash. Nothing is ever silent, and nothing can be pressed twice by mistake.
4. **Motion explains change.** Things rise in when they arrive, fold when they open, flash when they changed, shake when something is missing. Each effect has one meaning (§6), so people learn what it says.
5. **Nothing jumps.** Loading shapes match the content that replaces them. Buttons keep their width while busy. Hover moves only cards, and only by a small lift.
6. **Simple first.** Each extra effect, part or option needs a reason in one sentence (AGENTS.md "Decisions").

## 2. Words

Words are the last tool, used only for what structure, icons and colour can't say.

| Use words for | Don't use words for |
|---|---|
| Names of things: "Futsal Court 1", "Kick Off Arena" | Instructions: "Click here to add a venue" |
| Numbers, money, dates and times | Describing a screen: "This page shows your bookings" |
| The label of an action: "Add venue", "Accept" | Repeating what an icon and colour already say |
| A field's label (people using screen readers need it) | Placeholders that are hints. A search box says only "Search" |
| An error the screen can't show: "This phone number already belongs to Saman" | Success messages for things the user can see happen |

- **Empty states**: an icon in its hue, one short sentence, and the action that fills it. "No resources yet." + **Add resource**.
- **Icon-only buttons** carry an `aria-label` and show it as a tooltip on hover or focus. The tooltip is the name only ("Next day"), never a sentence.
- **Group headings in the sidebar** are left out: space and a hairline separate the groups.
- **Labels are short**: two or three words. A field that needs a hint gets a better label or a better control, not a hint line.
- All text still lives in `i18n/en/` (frontend.md) and uses glossary words only.

## 3. Colour

### 3.1 Surfaces are neutral

Backgrounds are plain greys with no hue. Colour sits on things, never on the floor they stand on.

| Token | Role | Light |
|---|---|---|
| `--tt-canvas` | Page background behind everything | `#F7F7F7` |
| `--tt-panel` | Sidebar, cards, table rows | `#FFFFFF` |
| `--tt-field` | Inputs, segmented controls | `#F2F2F2` |
| `--tt-hover` | Rows, menu items, nav rows under the pointer | `#EEEEEE` |
| `--tt-line` | The 1px hairline around panels and between rows | `rgb(24 24 24 / 0.08)` |
| `--tt-line-strong` | Popovers, dialogs, warning boxes | `rgb(24 24 24 / 0.14)` |

- **A hairline draws every edge.** Panels are told apart by a 1px line, not by heavy shadows or different greys.
- **Never an edge stripe.** No coloured bar down one side of anything: not on pills, calendar entries, rows, cards or the current page in the sidebar. The user turned it down on 2026-11-24. Colour goes in a tint, a tile, an icon or a full outline instead.
- **Shadow** is one soft two-layer shadow for cards (`--tt-shadow-card`) and a bigger one for dialogs and popovers. Nothing else casts a shadow.
- **Radius** has three steps: 6px for chips and icon buttons, 8px for buttons, inputs and rows, 12px for panels and dialogs. `rounded-full` is only for dots, avatars and pills.
- **Light only for now.** Every colour is a token in `packages/ui/src/theme.css`, shared with the portal, so dark mode is one more block of values later, not a rewrite. Never write a raw colour (`#fff`, `bg-white`, `text-gray-500`) in a component.

### 3.2 Hue says what kind of thing it is

A hue sits on an **icon tile** (`TopicTile`): a small rounded square, tinted in the hue, with the thing's icon. The same kind of thing has the same hue and icon on every screen: in the sidebar, in lists, in forms, in page headers and in empty states. The sidebar is the legend: a person who has used it knows the map.

| Hue | Token | Kind | Glossary things | Icon |
|---|---|---|---|---|
| Teal (the accent) | `--tt-hue-booking` | Bookings | Booking, Walk-in Booking, Repeat Series, Slot, the calendar | `CalendarDays` |
| Indigo | `--tt-hue-place` | Places | Venue, Resource, Photo | `MapPin` (venue), `LayoutGrid` (resource) |
| Violet | `--tt-hue-money` | Money | Payment, Transfer Receipt, Receipt Check, Refund, Price Rule, Advance, Balance | `Wallet`, `ReceiptText` |
| Orange | `--tt-hue-membership` | Memberships | Membership Plan, Membership, Check-in, a venue's Gym | `BadgeCheck`, `DoorOpen` (check-ins), `Dumbbell` (Gym) |
| Pink | `--tt-hue-people` | People | Customer, Staff | `Users` |
| Slate | `--tt-hue-plain` | Everything else | Closed Date, Blocked Time, settings | `CalendarOff`, `Ban` |

Within a kind, a few things have their own icon on the kind's hue: a Resource shows its type (`Goal` futsal court, `Table2` table tennis table, `CircleDot` pool table, in `components/resourceLook.ts`), Photos use `Images`, prices use `Tag`.

A new hue is the user's decision. Don't invent one; use slate until it is decided.

### 3.3 Tone says how it is doing

A tone sits on a **state pill** (`StatePill`: icon + label) or a **state dot** (`StateDot`: dot + label). When two states sit side by side, the main one is a pill and the other a dot, so a row never becomes a wall of pills.

| Tone | Colour | Means |
|---|---|---|
| `good` | Green | Fine, nothing to do |
| `busy` | Blue | In someone's hands, being worked on |
| `watch` | Amber | Needs attention soon; also "changed, not saved yet" |
| `bad` | Red | Overdue, rejected, destructive |
| `off` | Slate | Inactive, finished, nothing |

Each state has one tone and one icon, the same everywhere:

| Thing | State | Tone | Icon |
|---|---|---|---|
| Booking | Waiting for payment (`AWAITING_PAYMENT`) | watch | `Hourglass` |
| Booking | Waiting for receipt check (`AWAITING_CHECK`) | busy | `ScanSearch` |
| Booking | Confirmed (`CONFIRMED`) | good | `CircleCheck` |
| Booking | Cancelled, Expired | off | `CircleX`, `TimerOff` |
| Calendar | Blocked Time | off, with diagonal stripes | `Ban` |
| Payment | Waiting for check (`PENDING_CHECK`) | busy | `ScanSearch` |
| Payment | Accepted, Rejected | good, bad | `CircleCheck`, `CircleX` |
| Membership | Waiting for payment, Waiting for receipt check, Active | watch, busy, good | `Hourglass`, `ScanSearch`, `BadgeCheck` |
| Membership | Ended, Expired, Cancelled | off | `CalendarX`, `TimerOff`, `CircleX` |

**Colour is never alone.** Every tone comes with an icon or a label, so it can be read without seeing colour (WCAG AA).

### 3.4 Teal is the accent

Teal (`--accent`, `oklch(0.5 0.1 186)`, white text at 5.7:1, and still 4.5:1 as text on its own light tint) does two jobs only:

- **Actions**: the one primary button in a view, links, the focus ring, selected controls.
- **Where you are**: the current page in the sidebar (a teal tint). (The accent mark beside the page title was dropped for gen-ui V2's plain top row.)

Teal is also the bookings hue, because bookings are the product's centre. Green (`good`) is a different, yellower green, and always comes with an icon.

## 4. Type, icons and numbers

- **Font**: HeroUI's default system font stack. (Barlow was tried and turned down on 2026-11-24.) Sizes: page title in the top row `text-lg font-semibold`, record name in its header card `text-2xl font-semibold`, the calendar's date `text-3xl font-semibold`, section heading `text-lg font-semibold` in sentence case, body `text-sm`/`text-base`, small details `text-xs text-muted`. No uppercase labels anywhere.
- **Numbers** that line up in columns (money, times, counts) use `tabular-nums`. Money is formatted only with `formatMoney`, times only in the venue's time zone (frontend.md).
- **Icons** come from `lucide-react` only. Sizes: 16px inside buttons and pills, 18px in sidebar rows, 20px in the top row and the rail. Stroke width stays at the default 2. An icon that means a kind of thing or a state uses the icon from the tables in §3; don't pick a second icon for the same meaning.

## 5. The shell

The shell is built once, in `apps/console/src/layout/`, and wraps every page under the tenant.

```
┌───────────┬──────────────────────────────────────────────┐
│ ◆ TurfTap │ [≡] [←] Calendar                   [actions]  │
│           │                                              │
│ ▣ Calendar│   page content (rises in)                    │
│ ▣ Receipts│                                              │
│ ──────────│                                              │
│ ▣ Venues ▾│                                              │
│ ▣ Staff   │                                              │
│           │                                              │
│ ┌───────┐ │                                              │
│ │Tenant ⌄│ │                                              │
│ └───────┘ │                                              │
└───────────┴──────────────────────────────────────────────┘
```

### 5.1 Sidebar (from gam-ui V2)

- **Width** 256px open, 64px as an icon **rail**. The toggle sits at the start of the page's top row. The choice is remembered in `localStorage`. The width animates over `--tt-dur-3`.
- **Logo row** is 56px high, the same height as the page's top row, so the two line up across the seam.
- **Groups** (desk work, selling, setting up) are separated by space and a hairline, without headings (§2).
- **A section row**: its hue tile, its name, then on the right an optional count badge and an optional **+** action (e.g. "New walk-in booking"). Link and **+** are separate buttons, never nested. A section declares its badge with `useCount` in `config/nav.ts`; Receipt checks is the first (T20).
- **Two "you are here" marks that nest**: the section you are in turns its tile solid (white icon on the hue); the page you are on gets the teal tint fill.
- **Count badges** appear only when someone must act (receipts waiting for a check). A zero shows nothing. The number pops in when it changes.
- **Rail mode**: tiles only, centred. Hover or focus shows the name as a tooltip on the right after 150ms. A count shows as a small dot-badge on the tile's corner.
- **Phones and narrow screens** (below `md`): the sidebar becomes a drawer over a dimmed page. It closes on a tap outside, on `Escape`, and when the user goes to another page.
- **The bottom card** shows the tenant and your role. Pressing it opens a menu: Switch tenant (only with more than one tenant) and Sign out.
- **No sub-pages**: one topic is one page. When a topic grows a second list (the Gym's plans and memberships), it becomes a section of that page, not a page folded under the first.
- Only the pages a person may open are shown (`config/routePermissions.ts`). A section the person may not open is hidden, not greyed out.

Nav map, built and planned:

| Group | Section | Hue | Page | Ticket |
|---|---|---|---|---|
| Desk | Today (first row, the first page after sign-in) | plain, `Sun` icon | `/` | built (T56) |
| Desk | Calendar, **+** walk-in | booking | `/calendar` | T17, T18 |
| Desk | Receipt checks, with count badge | money | `/receipt-checks` | built (T20) |
| Desk | Check-ins | membership | `/check-ins` | built (T25) |
| Sell | Gym (`Dumbbell` icon): plans and memberships | membership | `/gym` | built (T22, T24) |
| Sell | Repeat Series | booking | `/repeat-series` | T21 |
| Set up | Venues (each venue, its resources) | place | `/venues` | built |
| Set up | Staff | people | `/staff` | built |
| Set up | History (Owners and Managers) | plain | `/history` | built (T52) |

### 5.2 The page frame

Every page uses `PageLayout` from `layout/`. It owns:

- **The top row** (as gen-ui V2): nav toggle, an optional back arrow, then the title in `text-lg font-semibold`, then the page's actions on the right. No accent mark before the title, no separate top bar and no breadcrumb trail. It always spans the page, whatever the content width.
- **`back`**: a detail page (a venue, a resource) shows an arrow before the title that goes one level up. There is never a second hop. The title then names the parent: "Venues" on a venue page, the venue's name on a resource page.
- **Width**: `width="full"` (lists, record pages, queues: up to 1600px), `width="form"` (a page that is one form: a 768px column on the left) or `width="fill"` (the calendar: the content reaches the bottom of the screen and scrolls inside).
- **Wide screens are used.** A record page puts its main sections in a wide column and its short ones (opening hours, Closed Dates, Blocked Times) in a 400px column beside them (`TwoColumns`), from `xl` up. Below that they stack.
- **Record header** (`RecordHeader`): a record page opens with a card holding the record's tile (solid, 56px) on a soft glow of its hue, its name and its details as icon + text pieces. Actions sit on its right.
- **Arrival**: the content rises in once when the page opens (§6).
- **Paused tenant** (`PLA-03`, D-41): while TurfTap has the tenant turned off, an amber box with a pause tile sits above every page: "This business is paused" and how to get it back. A save the API refuses for this reason brings it in at once.

## 6. Motion

All motion is plain CSS plus the browser's View Transitions, with no animation library. gam-ui does the same, and HeroUI v3's own animations are CSS.

### 6.1 Timing tokens

| Token | Value | For |
|---|---|---|
| `--tt-dur-1` | 120ms | Tone and colour changes: hover, pressed, selected |
| `--tt-dur-2` | 200ms | Things entering or leaving: rows, chips, panels |
| `--tt-dur-3` | 320ms | Folding, the sidebar width, drawers, dialogs |
| `--tt-ease` | `cubic-bezier(.2,.8,.2,1)` | Everything, except the small overshoot of `tt-pop` |

### 6.2 What each effect means

Arriving:

| Effect | The user sees | Plays when |
|---|---|---|
| Skeleton (`Skeleton`) | Grey shapes with a moving sheen, shaped like what is coming | First load only |
| `tt-rise` | A small rise (4px) and fade | Page content, tab content, a dialog's body, empty states |
| `tt-sweep` | Rows rise one after another, 30ms apart, first 12 only | A list's rows arrive for the first time, a new page of rows |
| `tt-card-in` | Cards rise a little further (10px) and settle, one after another | Cards and calendar entries arrive |
| `tt-grow` | A bar fills from the left to its value, just after its card arrives | Today's Channel share bars |
| `tt-ring` | A ring winds round to its value, just after its card arrives | A membership's days-left ring (`DaysRing`): the Gym page, a membership's window, the Check-ins desk |
| Count-up (`CountUp`) | A number counts up from zero to its value, quickly (under 600ms) | Today's numbers, first load only |
| `tt-bar-up` | A small bar grows up from the bottom | Today's day bars, just after their tile arrives |
| `tt-draw` | Lines draw themselves along their length | Today: the court markings in the greeting, then the How full ring; the Gym's heartbeat line |
| `tt-drain` | A thin ring around a button empties at a steady pace | The time left to undo something (a check-in's 5 minutes) |
| `tt-from-next`, `tt-from-previous` | The calendar grid and week strip slide in from the side you moved to | Next or previous day or week, a date picked |
| `tt-fade` | A plain short fade | Search, filter or sort swaps the rows |
| `tt-pin-drop` | A map pin drops onto its spot with a small bounce, one after another | Venues: a pin per venue on the drawn map in the header |
| `tt-reveal` | A bar uncovers itself from the left, its text never squashed | A resource's week of prices, row after row; a Blocked Time's little day bar |
| View transition | A card's tile travels into the page header | A resource card on the venue page opens the resource (skipped with reduced motion) |

Answering an action:

| Effect | The user sees | Plays when |
|---|---|---|
| Hover | Background tone change | The pointer is over anything pressable |
| Lift | Rises 2px with a bigger shadow (gen-ui V2) | The pointer is over a card, a summary tile or a calendar booking |
| Pressed | Shrinks to 98% while held (HeroUI's own) | A button or row is pressed |
| Spinner in the button | A spinner takes the icon's place (or the label's), the width doesn't change | Its action is running (§7) |
| `Collapse` | Height folds open or shut, with a fade | Sidebar sections, form steps, read ↔ edit |
| `tt-pop` | A small thing scales in with a slight overshoot | A badge count, a check mark, a new pill value |
| `tt-flash` | A soft tint in the thing's hue that fades | A field was filled in for the user; a part of a page a tile or link brought into view (`Spot`) |
| `tt-saved` | A green tint that fades | A value was just saved |
| `tt-ripple` | A green ring spreads out once behind a tick and fades | A customer was just checked in |
| `tt-landed` | A longer teal tint | A new row arrived: a booking created here, or one that came in live (T14 events); on Today, the card of the resource a walk-in was just booked on |
| `tt-nudge` | A short sideways shake | A required field is missing on submit |
| `tt-move-up` | The next thing slides up into the place of the one that finished | Today: a booking ends and the next one becomes "Now" |
| `tt-leaving` | The thing fades and shrinks where it was, then the space closes smoothly (`usePresence`, `SmoothHeight`) | A record was deleted, removed, cancelled or turned off |

### 6.3 Rules

- **Once.** An arrival effect plays when content first appears, never again on a background refetch. Only the skeleton sheen, spinners and the live dot (`tt-breathe`, a soft ring around something happening now) loop.
- **Nothing appears or disappears at once.** New things rise or land, removed things fade out in place (`usePresence`), and a box whose content changes eases to its new height (`SmoothHeight`). The calendar slides to a new date.
- **Hover moves only cards**: cards, summary tiles and calendar bookings lift (§8). Everything else changes tone only.
- **No long waits for effects.** Nothing over 400ms blocks a person from their next press, except the slower saved and landed tints, which never block anything.
- **Reduced motion.** With `prefers-reduced-motion: reduce`, every animation and transition is cut to near zero (one rule in `packages/ui/src/theme.css`), and view transitions are skipped by checking the media query first. Content still appears; it just doesn't move.

## 7. Loading

- **Never a lone spinner for content.** Anything that loads shows a skeleton shaped like the content it will become: a list shows skeleton rows with the same columns, a heading shows a skeleton title, the calendar shows its grid with skeleton blocks. When the data lands, nothing moves.
- **The shell never loads.** Sidebar and page frame stay on screen; only the parts waiting for data are skeletons.
- **First load only.** A refetch with content already on screen keeps the content (TanStack Query's `isPending` is true only on the first load). A live update swaps in quietly, and new rows play `tt-landed`.
- **Known parts show at once.** If a list already knows a record's name, its page shows the name straight away and skeletons only the rest.
- **Buttons that start work use `LoadingButton`** (`components/LoadingButton.tsx`). While the action runs it can't be pressed again and keeps its width. A button with an icon swaps the icon for a spinner and keeps its label; a button without one fades its label out and shows the spinner in its place. A row's own button (Reopen, Unblock) is busy only for that row. Never pass `isPending` to a bare HeroUI `Button`: it blocks presses but shows nothing.
- **Skeleton parts**: `Skeleton` from HeroUI for single shapes; `SkeletonRows` (`components/`) for lists. Each skeleton has `role="status"` with an `aria-label` from the catalog, so screen readers hear "Loading venues".

## 8. Every press and hover

| Element | Rest | Hover | Pressed | Focus (keyboard) | Busy | Done |
|---|---|---|---|---|---|---|
| Primary button (one per view) | Teal fill | Slightly darker teal | 98% scale | 2px teal ring, offset | Spinner, same width | Result shown in place (row lands, value flashes) |
| Other buttons | Grey fill or outline | `--tt-hover` | 98% scale | Ring | Spinner | As above |
| Icon-only button | Icon in muted grey | `--tt-hover`, icon to full colour, tooltip after 300ms | 98% scale | Ring + tooltip | Spinner | — |
| Danger action | Red outline or soft red | Darker | 98% scale | Ring | Spinner | `tt-leaving` on what it removed |
| List row | Panel | `--tt-hover` | — | Ring around the row | — | Opens the record's page |
| Sidebar row | Muted text | `--tt-hover`, text to full colour | — | Ring | — | Teal tint + bar |
| Calendar free slot | Empty | Teal tint with "+ 19:00" | — | Ring | — | Opens walk-in (T18) |
| Calendar booking | Tone tint with a thin outline, icon, name | Lifts; a details card shows who, phone, state, price, paid and Balance | — | Ring | — | Opens booking details (T19) |
| Card | Panel, hairline, soft shadow | Lifts 2px, bigger shadow, stronger line | 98% scale | Ring | — | Opens the record's page |
| Field | `--tt-field` fill + hairline | `--tt-hover` | — | Stronger line + ring | — | `tt-saved` after saving |

- **Everything pressable** has `cursor: pointer`, a hover tone, a pressed look and a visible focus ring. Nothing that can't be pressed looks pressable.
- **The primary action stays enabled.** Pressed too early, it doesn't explain in a sentence: it moves the focus to the first missing field, marks it red and plays `tt-nudge`.
- **Destructive actions ask first** in a dialog that names the thing, says what goes with it, and has **Keep it** (**Keep them** for a person) as the cancel button. Undoable or unsaved things don't ask.
- **Success is shown where it happened**, not in a toast: the row lands, the value flashes green, the pill pops to its new state. Toasts are for failures (frontend.md) and for things that happen off-screen.
- **Touch targets** are at least 40×40px, because desks often use tablets. Small chips (h-8) grow to 44px on touch screens (`pointer-coarse:h-11`).
- **Keyboard**: everything works without a mouse, in reading order. `Escape` closes the topmost layer.

## 9. Page patterns

These are the shapes to reuse. Build new screens from them before inventing a new one.

- **Card list** (venues, staff, resources on a venue, the Gym's memberships): cards that fill the width (`CardGrid`, `CardCell`), as gen-ui V2's Users and Groups pages. A card holds the record's tile or avatar, its name with details under it, and a footer line split by a hairline. The name is the card's link and covers the card (`CARD_LINK`); the card's own icon buttons sit above it. The page's create button sits in the top row and opens the form in a window (`FormModal`); inside a section, a dashed **+ Add …** card ends the grid (`AddCard`). A new card lands, a removed one fades out.
- **Summary tiles** (`SummaryTiles`): above a list or the calendar, a row of counts that double as filters, as gen-ui V2. Pressing one shows only (or highlights) what it counts; pressing it again clears it. Each tile has its kind's hue or its state's tone.
- **Search** comes with a list that people look things up in (staff): a `SearchField` that says only "Search", and a live count ("3 of 5 people") beside it.
- **Row list** (inside a section: Closed Dates, Blocked Times): one panel of rows (`Rows`, `Row`). The last line is a dashed **+ Add …** slot (`AddSlot`) that unfolds the form in place and folds again after saving; the new row lands (`tt-landed`). Empty: one short line (`EmptyLine`).
- **Section** (`Section`): a panel on a record page with its tile, a sentence-case heading and a count, then rows, an empty line or a form, and its add slot last. Dates in rows are a small tear-off page (`DateStub`) that screen readers hear as the full date.
- **Record page** (a venue, a resource, a booking): three layers. The header says *how it is doing* (tile, name, state pills, main action). The sections say *what it is* (read first, a pencil edits in place). The tabs or lists below say *what happened* or *what belongs to it*. On wide screens the short sections sit in a column beside the rest (`TwoColumns`).
- **Form**: one column of fields, two side by side where they pair up (date and time, bank and branch). Choices you can see beat dropdowns when there are a handful: `ChoicePills` for one of a few (radio), `TogglePills` for any of a few (checkboxes, such as weekdays). Fill in what can be worked out (a resource picked fills its venue), and flash what was filled. The submit button sits on the left at the end; a saved note that says something the screen can't show (a WhatsApp message goes out, settings apply to new bookings) appears beside it with a green check. A new record with more than two questions asks **one at a time** (`StepFlow`): each question under a short heading slides in from the side it came from, and answered ones fold into a line of chips on top that go back to them (`AnswerLine`, the same line as the quick walk-in and the Gym's sale). A number with usual values is pills of those values plus a dashed **Other** that unfolds a field (`PresetPills`), so typing is only for the unusual. Where another record already holds the answer (another venue's address, phone, hours or payment settings; another resource of the same type), it is offered as a dashed "Like City Arena" chip that fills everything in one press. Opening hours are never typed: a two-thumb track per day from midnight to midnight in 30-minute steps, or one track with day pills when **Same hours every day** is on (`HoursEditor`); screen readers hear each thumb as "Monday opens, 06:00".
- **History** (T52, `HIS-02`, `HIS-03`): a timeline (`HistoryTimeline`), newest first, under a small heading per day on the venue's clock ("Today", "Yesterday", "Mon 30 Nov"). Each entry has a tile: the icon of what happened, tinted by the tone of where it ended (the same icons and tones as the record's states: accepted green, rejected red, cancelled grey), or in the record's hue for a plain change. Beside it: what happened ("Booking cancelled") with the time, who did it with an icon for the kind of person (a staff member's or customer's name; "Assistant", "TurfTap" or "TurfTap support"), the reason in a grey box, then the fields that changed as old (struck through) → new. Ids and inner fields stay hidden; a personal field says "Changed, not shown". A record's History (`RecordHistory`) sits last in the booking window and under a receipt check, folded shut with its count beside the heading; in a membership's window it is open. The tenant's page (Owners and Managers) puts the timeline in the wide column and the filters in the side column: when as pills (Today, Last 7 days, Last 30 days, All time), then person, kind of change (which unfolds "What happened" for that kind) and venue (only with more than one) as dropdowns that start at "Everyone", "Everything" and "All venues", and **Clear**. Older entries load with **Show older** at the bottom.
- **Pages outside the shell** (sign in, choose a tenant, no access): the brand mark, then one small centred panel (`CentredPanel`).
- **Gym** (T22, T24, `MEM-01` to `MEM-05`): one page for everything the gym sells and who holds it. From the top:
  - **Hero**: an orange card (`tt-surface`, `tt-glow`) with a heartbeat line that draws itself (`tt-draw`): across the card between the counts and the actions from `lg` up, and after "8 in today" on narrower screens, where the actions sit below. It holds the day, "8 in today" (a breathing dot and `CountUp`), the faces of today's check-ins (up to 6, then "+2"; each says "Saman Perera at 08:30"), and the pills of what needs a hand ("1 receipt to check" blue, "4 owe a Balance" and "5 ending this week" amber), each of which shows those memberships in the list below and scrolls to it; with nothing waiting, one green "All clear". On the right, two big actions: **Check in** (opens Check-ins, at the gym picked here if one is) and **Sell a membership**; each is a tile over its label until it is wide enough (17rem) to lie flat, so a long label never squeezes its arrow. While the plans on sale load, a grey shape keeps the sell action's place. With more than one gym, the venue pills ("All gyms" first) sit at its top and narrow the whole page.
  - **Plans**: the plans on sale as price cards on a soft orange wash, shortest first, the length large in orange ("1 month"), the name, the price and "10 active". With more than one gym on show, each gym's plans sit under its name, and each gym's row ends with its own **+ Add a plan**, which starts with that gym picked. Pressing a card sells that plan; the turn-off icon sits in its corner (Owners and Managers). "2 turned off" shows the turned-off ones, dimmed with a Turned off pill. A dashed **+ Add a plan** card ends the row. The row scrolls sideways on a phone and is a grid from `sm`; while it loads, skeleton price cards hold its place. Add a plan asks for the venue (only with more than one gym), the length as pills (1 day, 1 month, 3, 6, 12 months, or Other for a number beside **Days** / **Months**), the name, filled in from the length ("Monthly", "Yearly", "Day pass", "10-day pass") with a `tt-flash` until typed over, and the price.
  - **Memberships**: a search by name, phone or plan with a live count, the filter chips with their counts (All, Active, Ending soon, Balance owed, Waiting for receipt check, Waiting for payment, Ended or cancelled; an empty chip hides; the two waiting states are apart so each chip's dot has the state's own tone, and "1 receipt to check" in the hero shows exactly what it counts), then the cards. The order puts what needs a hand first: receipts to check, money owed, waiting for payment, active ones ending soonest, then finished ones, most recent first. "Ending soon" is active, 7 days or fewer left, and not already renewed. A card holds the customer's avatar, name and phone on top, then a ring of the days left (`DaysRing`: "25 days left" in green, amber from 3 days left when MEM-06 reminds the customer, grey "to start" for a later start, the state's icon for other states) beside the plan, its dates, the venue (with more than one gym) and the state pill. The pill is left out for an active one: the green ring already says it. The footer has the price with a Paid dot, or only the amber "Balance LKR 5,000" when money is owed, and at most one action: **Take cash** (a Balance owed; opens the membership with the cash form unfolded), **Renew** (ending soon or ended) or **Check receipt** (opens Receipt checks). While the list loads, skeleton cards of the same shape hold its place. Pressing the name opens the membership in a window: a card on an orange wash with the days ring, the plan, dates and state pill, the phone and venue, Price, Paid and Balance, then **Take cash**, **Renew** when it applies, then its History (T52).
  - **Selling** asks one thing at a time, like the quick walk-in, with the answers as one line at the top (`AnswerLine`): which plan (price cards with the length as a solid tile), who (`CustomerPicker`), then payment: a summary with the customer, the days it runs ("Wed 20 Jan → Fri 29 Jan", worked out with the same rule as the API), the length, Price and Balance, then Paid in cash or Pay later and **Sell membership**. It starts today; pressing "Starts today" in the answer line offers the next 14 days. A plan pressed on its card skips the plan question; **Renew** skips to payment. For a customer who already holds the plan, the start moves to the day after the current one ends and the summary says "Renewal: the current one ends Sun 14 Feb". After the sale the filters clear and the new card lands. The same window opens from Today's shortcut and from the Check-ins desk.
- **Check-ins** (T25, `MEM-05`): a desk page in two columns, built to check a regular in with one press from their card, or two after typing a few digits. Only venues with a gym are listed; with none, the page says how to turn one on, with a link to Venues for those who may open it.
  - **Desk card** (main column, `tt-surface`, `tt-glow` in orange): the venue pills when the person works at more than one venue with a gym (the venue picked last is remembered on this device, since a desk stands at one venue; **Check in** on the Gym page with a gym picked opens the desk there), then the solid door tile beside a large search box ("Phone or name", focused on arrival).
  - **Not in yet today** (under the desk card while nothing is typed): up to 12 cards of customers who can come in today and haven't (those seen most recently first, then other members), in a grid. A card has the avatar, the name, the plan and its days left (amber from 3 days left), and on the right one action: a green **Check in**, which checks a regular in with one press; a green tick pops with "In at 08:30", then the card fades out and the row lands in Today (Undo is there for 5 minutes). Someone who owes a Balance has an amber dot on the avatar, the amount in amber, and **Take cash**, which opens them with the cash form already unfolded. Pressing the name opens the customer, with their number in the search box. While it loads, skeleton cards hold its place.
  - **Finding**: as they type (3 characters or more) matching customers rise in as cards with their avatar; a whole phone number that belongs to one customer opens them straight away. Nobody found: a short line and, for those who may sell, **Sell a membership**.
  - **The customer**: their avatar, name and phone, and **Someone else** (an icon on a phone) to start again. Then their memberships at this venue as cards, usable first: the days ring, the plan and its dates, and on the right what can happen (full width under it on a phone). A usable one has one big green **Check in** (`tt-accept`); when it lands, a green tick pops with a `tt-ripple`, the card plays `tt-saved` and says "In at 08:30", and the search text is selected so the next number replaces it. One that can't be used shows why in a box tinted by tone: amber for something to fix ("Not paid yet", with a link when a receipt waits for a check; "Balance owed" with the amount and **Take cash**, which unfolds the cash form; once paid, **Check in** pops in), blue for "Not started yet" with the start date, red for "Ended" with the end date and **Renew** (it opens the sale with the customer and plan answered, straight at payment), grey for "Cancelled". Finished ones show only when nothing current is left, and then only the latest. No membership here: a short line and **Sell a membership**, which opens the sale with the customer answered; once sold, their new card appears ready to check in. When the API refuses (for example one a day already used), its message shows under the card and the card shakes.
  - **Today** (side column): a panel whose header, on an orange wash, has the solid door tile and the count large in orange (`CountUp`). Then who came in, newest on top: avatar, name, plan and the time in an orange chip; a new one lands. Pressing a name opens that customer at the desk. For 5 minutes a row has an **Undo** button whose ring drains (`tt-drain`); the undone row fades out.
  - Arrival: the desk card, then the Today panel, rise in (`tt-card-in`); while the venues load, both show their own shapes as skeletons.
  - The venue page has a small **Gym** panel (VEN-08): the Owner's switch "This venue has a gym", and, folding open below it when on, "Allow more than one check-in a day". Each saves as soon as it is turned; a refusal shows as the usual error toast. The Gym page also lists only venues with a gym.
- **Queue** (receipt checks, T20, redesigned with Today's look): a header card on a violet wash (`tt-surface tt-glow`) holds the money tile, the big count ("7 receipts to check"), "Oldest waiting 2 days" (amber with a history icon when it is from before today), a bar that fills green and red as receipts are accepted and rejected on this visit ("2 of 7 checked", "2 accepted"), and three filter chips (`StateChips`): **All**, **Checks pass** (green) and **Needs a look** (amber: anything the AI flagged). A chip shows only its receipts and opens the first; with none, the list says so with **Show all**. From `lg` up the list (320px, 360px from `xl`) stays in view beside the receipt being checked. The oldest opens first; pressing a row opens that one. The items stay oldest first, split under **Earlier** (amber, history icon) and **Today**, each with its count, on the venue's clock. A row shows the customer's face (`Avatar`) with what it pays for as a small solid badge on its corner (the resource's type, or the membership tile), the name with the amount on the right, the resource and time (or the plan), how long it has waited, and one dot with the worst thing the AI found ("Used before" red; "Amount differs", "Date isn't recent", "Couldn't read" amber; "Checks pass" green; "AI still reading" grey). Below `lg` it works like a chat app: the list fills the page, each row with a chevron; pressing one slides the receipt in from the right, with a back arrow in the top row, and the phone's own back gesture works too (the open receipt is `?receipt=<id>`). Going back slides the list in from the left where it was scrolled to. After a decision there the list comes back, the decided row fades out, and a line above says "Accepted" or "Rejected" with the name and amount, and **Check next**. The check shows, from the top: a card with the customer's face, name and phone, what it pays for on a solid tile with its time (or the plan and dates, T24), its state pill only when it isn't the usual "Waiting for receipt check" (such as Cancelled), and "2 of 7" with previous and next arrows. Then **the verdict**: one band in its tone with the AI's finding in a few words, worst first: "This receipt was used before" (red, with **Open the earlier booking**, which opens that booking in a window), "Couldn't read this receipt", "The amount doesn't match" with "LKR 500 short" or "over", "The date isn't recent", "Only partly read" (amber), "Everything matches" (green, its tick ripples once) or "The AI is still reading this receipt" (grey, breathing). Then the receipt (image or PDF) beside the amounts (due and read with = or ≠ between them in their tone), what the AI read with a pill per flag, and the decision panel. Pressing the image zooms in where it was pressed and moving pans; pressing again zooms out. **Open full size** is a round icon in the corner. When narrow the check is one column, amounts first, with the decision panel pinned to the bottom of the screen. **Accept** is green (`tt-accept`) and takes the wider share when every check passes; **Reject** is soft red. Reject swaps both for the reject step: "Why reject it?" with ready reasons as pills ("This isn't a transfer receipt", "The amount is wrong", "The payment isn't in our account", "The receipt is unclear", "This receipt was already used", "Other reason", which unfolds a typed reason). The reason that fits the verdict is already picked, with a sparkle (amount → "The amount is wrong", used before → "This receipt was already used", unreadable → "The receipt is unclear"), so most rejects are two presses. Under the pills a green chat bubble, "WhatsApp to Nimal", shows the reason the customer is sent, word for word. Then **Reject receipt** and **Back**, with "The customer gets the reason on WhatsApp." beside them until that bubble shows. After a decision the next receipt down the list slides in (not the oldest again), the decided row fades out and the sidebar count drops with a pop. Keys, shown in the buttons' tooltips: **A** accepts, **R** rejects, **Escape** steps back, **←** and **→** move between receipts. When nothing is left, a green card draws a tick and says "All caught up", with what this visit got through ("You checked 5 receipts", "4 accepted", "1 rejected"). If someone else checked a receipt meanwhile, the API's message stays above the next one.
- **Today** (T56 to T59, `TOD-*`): the first page, built to be read top to bottom in order of importance. It is the first page with the livelier look (2026-11-30, the user found the console "lifeless"): bigger 20px corners and a softer, deeper shadow (`tt-surface`), a soft wash of the hue from a corner (`tt-glow`) on headers and number cards, solid hue tiles with a lighter top for things you press or headline (`tt-tile-solid`), and customers shown by their initials on their own colour (`Avatar`; the colour comes from the name, so the same customer always looks the same, and its hues stay apart from the kinds' hues). The rest of the console moves to this look screen by screen. A part the role can't use is left out, not greyed.
  - **Greeting** (first, full width): a big card with a teal glow and a futsal court's markings that draw themselves as the page opens (`tt-draw`), fading out towards the text. It holds the day ("Monday 30 November"), "Good evening, Saman" (the person's first name, or the tenant's name; morning from 04:00, afternoon from 12:00, evening from 17:00 on the venue's clock), an amber pill with a live dot counting everything in Needs you ("7 things need you"; nothing when all is clear, as Needs you says so), the venue's clock large in teal on the right, then the venue pills (one row in a rounded track, the picked one solid teal; it scrolls sideways on a phone) when the person works at more than one venue, the choice kept in `localStorage`. From `lg` up the shortcuts sit at its bottom; below that they come after Needs you. Then a main column and a 360px side column; below `lg`, one column in the order Needs you, Shortcuts, Now and next, Today so far, This week.
  - **Get set up** (T58, Owners, until done): one panel at the very top, with a soft teal glow behind its heading and a segment per required step that fills teal (all green when done). The four steps are cards: Add a venue and Add resources (place hue), Choose how customers pay (money hue; bank details or Pay at Venue at every open venue), Invite staff (people hue, "Optional"). They lie in a row of four when the panel is wide, two by two in the middle, and one under another when narrow, following the panel's own width. The next step to do has a teal outline and tint with a solid teal arrow; another open step has a grey chevron and lifts on hover; a step waiting for a venue is dashed and faded with nothing to press; a done one sits flat with a green tick and what it holds ("Kick Off Arena", "4 resources"). Pressing a step opens where it's done with the form ready: Venues with **Add a venue** open, the venue with **Add a resource** open, the venue scrolled to Payment settings with a violet flash, Staff with **Add staff** open. A step done since the last visit pops its tick. When the required steps are all done, the last tick pops, then the panel fades and folds away (`tt-leaving`, `Collapse`) and never comes back for that tenant (remembered in `localStorage`); a tenant already set up before its Owner first saw Today never shows it. While nothing can be booked and no venue has a gym, Today shows the panel alone (other staff: one "No resources to show yet." empty state), and it waits for the venues and resources so the first thing to rise in is what stays.
  - **Needs you** (main column, first): a panel per kind, side by side when there is room (receipts in money hue, Balances in booking hue, memberships in membership hue), each with a solid tile, name and a count in its hue on a header washed in that hue, then up to 3 rows and a "+ N more" row that opens Receipt checks, the calendar or the Gym. A row is the customer's avatar and name, what it is for (resource and time, or the plan) and the amount with an arrow that slides in on hover; a Balance owed is amber. Receipts oldest first, with how long they have waited; Balances soonest first; memberships owing longest first. A receipt row opens it in Receipt checks; a Balance opens the booking's window with **Record cash** unfolded; a membership opens its window with **Take cash** unfolded. A row dealt with fades out, the next one lands, and the count pops down; an emptied panel fades away. Nothing waiting: one green card with a tick that pops with a ripple, "All clear".
  - **Shortcuts** (in the greeting on wide screens, after Needs you on phones): cards with their kind's solid tile, which grows and tilts a little on hover, and a round arrow that fills with the hue; the cards lift on hover, side by side; on a phone each is a tile over its label: **Walk-in booking** (booking), **Check in** (membership; only with a gym on show) and **Sell a membership** (membership; only where plans are on sale), which opens the sell form over Today. **Walk-in booking** opens a window (T57, `TOD-02`) that asks one thing at a time, each under a short heading, sliding in from the side it comes from (`tt-from-next`, `tt-from-previous`): the type as tiles with their type icon (left out when the venues on show have one type); how long as pills ("30 min", "1 hour", "1½ hours", up to "3 hours", only lengths a resource's slots add up to); when as tiles of today's free start times, soonest first, one per time (and per venue when the type is at more than one), each with the time large and the resource it gets under it (and the venue when needed), the first 9 then **Later times**, and **Another day**, which asks which day as tiles of the next 14 days ("Today" over today's number, else the weekday) and then shows that day's times; who (the customer picker, see Calendar; a press moves on, a new customer needs **Next**); and payment (the walk-in form's slot card with the price, Paid in cash or Pay later with the Balance, then **Book**). Picking a tile or pill answers at once and moves on. Each answer folds into one teal line at the top (type icon "Futsal court", "1 hour", "18:30 Court 2", the customer), popping in; pressing a part goes back to that question with it marked, and anything it no longer fits (a time after a new length) is asked again. Nothing free for that length: a line saying so ("Nothing free on Thu 3 Dec for 2 hours") with the shorter lengths as pills and **Another day**. After booking, the window closes and the card of the resource it went to plays `tt-landed`.
  - **Now and next** (main column): resource cards in a grid, under a venue heading each when more than one venue is on show. A card: the resource's type tile and name, then the shown day as a timeline from opening to closing (its hours written under the ends): each booking a block in its state's tone, Blocked Times striped grey, time already gone washed pale and a red line at now; it grows in from the left after the card arrives and screen readers hear "3 bookings that day". Then **Now** in its own rounded box (playing: a teal tint with a live dot, the customer, a teal bar filling as time passes, "25 min left", an amber dot for a Balance; free: a dashed teal outline; closed: grey; blocked: grey stripes) and **Next** (customer, "in 40 min" within the hour and the time after that, a state dot when not confirmed). Both parts keep their height whatever they hold, so nothing jumps. Pressing a booking opens its window, as on the calendar. A free card reads "Free until 19:00" (the next booking, Blocked Time or closing) or "Free for the rest of today" in teal, with a teal tint and a **+** on hover; pressing it opens the walk-in window at the customer question, with that resource, one slot and its soonest free start already answered. A Blocked Time in progress reads "Blocked until 15:00" in grey. When a booking ends, Next slides up into Now (`tt-move-up`). A closed venue's cards say when it opens ("Opens 06:00", or "Opens Thu 06:00" for another day) and show that day's first booking marked with the day ("Thu 07:00"). The clock moves on every 30 seconds.
  - **Today so far** (side column): one panel with today's bookings and check-ins (only with a gym) as large numbers beside solid tiles; Owners and Managers also see how full today is as a teal ring that fills once (`tt-draw`) with the percentage inside.
  - **This week** (side column, Owners and Managers): a tile per number (Money taken, How full, Active memberships only with a gym) with this week's value so far, an arrow and the change from the same days of last week ("↑ 12% vs last week": green up, red down, grey level, always with the arrow; none when last week had nothing), and seven small rounded day bars in the tile's hue on a pale track of it, Monday first, today's the strongest and days still ahead the palest, growing in after the tile arrives (`tt-bar-up`). Comparing the same days keeps a Tuesday from always looking worse than a whole week. Pressing a tile opens Summaries once T54 exists; until then tiles don't press and don't lift. After them, **Where bookings came from** (T59, `SUM-05`) has no day bars: a row per Channel the contract lists, in its order, with its icon and name, this week's held bookings so far (waiting for payment, for a check, or confirmed) and below them a thin bar of its share in the booking hue that grows in from the left (`tt-grow`). A Channel with none still shows, at 0 with an empty bar, so the rows never move and a quiet Channel is visible.
  - Arrival: Get set up, Needs you, Shortcuts, Now and next, then the side column rise in that order (`tt-card-in`), and numbers count up once.
- **Calendar** (redesigned 2026-11-30 in Today's livelier look): a header card, then the grid, which fills the screen down to the bottom edge.
  - **Header card** (`tt-surface`, `tt-glow` in teal), from the top: the venue as one row of pills in a rounded track (`TrackPills`, the picked one solid teal; it scrolls sideways on a phone; just the venue's name with one venue), and Day/Week as a segmented control whose solid teal thumb slides. In the week view a second track of resource pills, each with its type icon, folds open under it. Then the date as the largest text on the page; pressing it opens a month to jump to. Under it a pill saying where that is from today ("Today" solid teal with a live dot, else "Tomorrow", "In 3 days", "2 days ago"; "This week", "Next week" in the week view) and the venue's time zone. On the right, the **week strip**: seven day buttons with the weekday (one letter on a phone, where "Mon" doesn't fit), the day number and up to three dots under it for how full that day is (one up to a third, two up to two thirds, three beyond; none when nothing is booked); today has a teal outline and a teal number, closed days are striped. Dots, not a bar: a thin bar on a quiet day shrinks to a speck that reads as noise. Pressing a day opens it. Previous and next arrows sit at the strip's ends, and **Today** beside it (an icon on a phone, where the strip fills the width). Last, under a thin line, the **state chips**: Bookings (with how full the shown time is as a teal ring with the percentage in it), Waiting for payment, Waiting for receipt check, Confirmed, each a round tile in its tone, its name and its count. Pressing one makes its bookings stand out and fades the rest; a chip at 0 is softer. **New booking** (solid teal, `N`) sits at the right end, full width on a phone.
  - **Grid**: it scrolls inside, with the column heads staying on top and rising in one after another. A head shows the resource with its solid type tile (or the date in the week view), the share of its open time taken ("45%", left out on a phone and in the week view) over a bar that grows in, and one status line: on today, "On now · until 19:00" in teal with a live dot, "Blocked until 15:00", "Free until 18:00" or "Free for the rest of the day", or "Done for today" after closing; on other days the number of bookings ("Nothing booked yet" ahead, "No bookings" past); "Closed" when shut. Time already gone is greyed. A red line with a breathing dot and the time marks now across today's columns, drawing itself across once: the one loud element. When the grid opens on today it scrolls so now sits a third of the way down. Bookings are rounded cards tinted in their state's tone: the time with the state icon, the customer's `Avatar` and name, the phone number on tall ones, an amber dot when a Balance is owed, and a solid "On now" tag with a live dot and a ring in the tone while it is being played. Hovering a booking lifts it and shows a details card. Only a time that can still be booked can be pressed: a whole slot that hasn't started, on the resource's Start Interval, before closing and clear of anything else (the API's own rule). Pointing at one (or moving focus to it) draws the whole slot it would book as a dashed teal block with "+ 18:30–19:30", so its length is never a guess. Pressing it opens the walk-in form in a window (T18): the slot and its price on top, how long as pills ("1 hour", "2 hours", up to 6 slots and only as many as are free in a row), then who (the customer picker, below), then for an Owner or Manager **Repeat every week** (T21): it folds the payment choice away and unfolds the number of weeks with the first and last date beside it, and the button becomes **Book 4 weeks**. Otherwise Paid in cash or Pay later with the Balance beside it. **Book** stays off until someone is picked. If some weeks aren't free, nothing is booked and a panel takes the button's place: a red calendar tile with "2 weeks aren't free" and "2 of 4 weeks are free", the clashing dates as red date pages (`DateStub` with a tone), then **Skip and book 2 weeks** and **Cancel**, which goes back to the form. Pressing a booking opens its details in a window (T19), titled with the customer's name: the resource, time and state pill, the phone and the booking's Channel (its icon and name, as in the hover card), with Price, Paid and Balance on top, the cancel reason if any, its payments as rows, then the actions the booking and the person's role allow: **Record cash** (a confirmed booking with a Balance; the amount starts at the Balance), **Record refund** (a cancelled booking with money paid; Owner and Manager only, from `REFUND_ROLES` in the contract) and **Cancel booking** (a reason is required, with **Keep it** beside it) and, for a booking in a Repeat Series, **Cancel the rest of the series** (Owner and Manager; the same reason form, and it cancels every booking in the series that hasn't started). A series booking shows a repeat line ("Every week, 8 weeks from Fri 25 Dec") under the phone number, with a Series cancelled dot once it is. Each action unfolds its small form in place; after saving, the amounts pop to their new values and the new payment row lands. The window stays open after cancelling, so a Manager can record the refund next. A booking arriving live plays `tt-landed`; one that ends fades out.
  - **New booking** opens Today's quick walk-in (below) for this venue, starting on the day shown (today if it has gone); that day shows as an answer at the top when it isn't today. After booking, the window closes, the calendar moves to the booking's day and the booking lands.
  - **Customer picker** (both walk-in windows and the Gym's sale, `CustomerPicker`): one search box, "Phone or name", with **New customer** beside it ("New" on a phone), so adding someone is never a hidden trick. Empty, it shows the **Recent customers** (the people of the latest bookings, up to 6) as pills with their avatar; one press picks one. Three letters or more list the matching customers as cards to press. A whole phone number that belongs to someone picks them at once; one nobody has yet unfolds "New customer: 077 555 1234" with a Name field. When a search finds no one, a card offers to add them in one press ("Add “Kamal” as a new customer"), carrying the letters into Name or the digits into Phone number. **New customer** swaps the search for a dashed panel with **Search** to go back: Phone number first (a number left unfinished says so), then Name slides in once the number is whole and new. A number that belongs to someone picks them, marked "Already a customer", and their name on record is kept. The picked customer shows as a teal card with their avatar, name and phone, and **Someone else** to start again. In the quick walk-in, pressing a customer answers Who and moves on.
  - **Keys**: ← and → move a day or a week, T goes to today, D and W switch the view, N starts a new booking. Tooltips show the key.
  - The whole week loads at once, so moving between its days is instant and the strip can count each day.
- **Venues** (redesigned 2026-12-01 in Today's livelier look, `VEN-01` to `VEN-08`, `PAY-01`, `PAY-02`). The goal of the section is a venue that is ready: one with opening hours, a way to pay (a bank account or Pay at Venue) and, unless it is a gym, a working resource. A gym with no resources is ready for memberships. Photos are optional.
  - **No venue yet** (Owners): in place of the header and cards, one card with a teal-outlined path Venue → Resources → Payments → Bookings (side by side when wide, one under another on a phone), a drawn plot with a pin dropping onto it, and one big **Add a venue**. The top row's button is left out so there is one clear action. Other roles see the "No venues yet." empty state.
  - **List page header** (`VenuesHero`, `tt-surface`, `tt-glow` in the place hue): the venue count large, "2 of 3 open now" with a breathing dot, the resource types as named chips ("2 futsal courts"), and either "1 venue to finish" with a ring or a green "All ready for bookings". From `lg` up a drawn map sits on the right where one pin per venue drops in (`tt-pin-drop`); an open venue's pin starts breathing once it has landed. Narrower, the map is left out so it never runs under the text.
  - **Venue cards**: the cover photo, or a line drawing of what the venue holds (a futsal court, a table, a dumbbell for a gym, an empty dashed plot) that draws itself; an open pill ("Open · until 22:00", "Open · until midnight" for a day that runs to 24:00, "Opens tomorrow 06:00", "Closed today · Poya day"); the place tile; the name and address; a little week of seven bars for the opening hours, today marked. The footer of a ready venue has its type counts, an orange **Gym** chip when it has one, and a calendar button (only when it has resources). One not ready yet has a ring and "2 steps to go", and a solid button for the next step this person may do ("Add a resource", "Set opening hours", "Set how customers pay"), which opens the venue with that form ready. Turned-off venues are faded, sort last and ask for nothing; with nothing to count they have no footer.
  - **Add a venue** (Owners): a window that asks one thing at a time (`StepFlow`, with a short segment per question at the top right): the name, where it is (address, then phone with the other venues' phone numbers as chips), and when it is open (`HoursEditor`, with "Like <venue>" chips). Errors are worked out as people type and show after a first **Next** with something missing (the fields shake); a name another venue has shows at once. So fixing a mistake never moves the button from under the finger. After adding, the venue's page opens, where its next step is the main button.
  - **Venue page header** (`VenueHero`): the picture, the name, the address, the phone as a call link, the open pill and "Ready for bookings" (or "Ready for memberships" for a gym with no resources) or "2 steps before bookings" with a ring. On the right the main button is the next step this person may take ("Set how customers pay"), then **Open the calendar** (**Open check-ins** for a gym with no resources), solid teal when nothing is left to do, and **Edit** for Owners (name, address and phone in a window; only what changed is sent; another venue's name is refused as it is typed). Under it six tiles of one height: Resources, Opening hours, Payments, Photos, Closed Dates, Gym. A turned-off venue shows a grey Turned off pill in place of the open and ready pills, and its tiles ask for nothing. The calendar button shows only when the venue has a working resource. The header's layout follows its own width (container queries), so beside the sidebar on a tablet the picture sits on top instead of squeezing the name. A tile scrolls its part into view and flashes it (`Spot`, which keeps following the part while what is above it is still loading). An amber tile still needs setting up: for someone who may set it up it opens the form at once (the add-resource window, or the hours or payment editor).
  - **Sections** use `Section` with `lively` (20px corners and a solid tile, as the header). They are read first; the Owner's pencil edits in place. Opening hours show the week, today marked; a venue with no hours yet starts its editor at every day 06:00–22:00. Payment settings show a skeleton while loading, the bank account as a card in the money hue with a button that copies the account number, and each setting as a big value with a short name ("Cancel up to · 6 hours before"; screen readers hear the full sentence). With no way to pay yet, the empty bank card is itself the button (**Set how customers pay**) for the Owner; others read "The Owner adds it here." Setting payments up the first time asks one thing at a time (`StepFlow`): "How do customers pay?" as two cards (Bank transfer, Pay at Venue) where a press answers and moves on, with "Like <venue>" chips that fill everything and jump to the last question; then "Which account do they pay into?" (the big Sri Lankan banks as pills plus **Other bank**, account name, number, branch; errors show after a first **Next** and update as people type); then the rules, already picked (the Advance, the time to send a receipt from 10 min to 24 hours, the Repeat Series days as pills 1 to 7 with "days before", and the cut-off) and **Save**. Pay at Venue skips the account and asks only the cut-off. Changing settings already made shows everything at once, pre-picked; choosing Pay at Venue folds the bank part away (`Collapse`).
  - **Add a resource**: the type as three tiles ("2 here" under types the venue has), then one screen with everything filled in from the newest resource of that type, the name counted on ("Court C" after "Court B"), and "Like Court B" chips, one per different way that type is set up (slot, start interval, price), shown only when there is more than one. Most adds are two presses.
  - **Close a date**: the next 14 days as tiles (today first; days the venue doesn't open are striped; days already closed can't be pressed), **Another date** for later days, and reason chips (Poya day, Public holiday, Maintenance, Private event). Pressing **Close this date** with no day picked shakes the tiles.
- **Resource page** (redesigned 2026-12-01 in Today's livelier look, `VEN-05` to `VEN-07`; `BKG-*` bookings show where a block would land). Prices and Blocked Times are things an Owner sets up once and then reads at a glance, so both are drawn, and adding either is picking, one question at a time.
  - **Getting there and back**: a resource card on the venue page opens it, and its type tile travels into the page's header (a view transition). The top row's back arrow goes to the venue. The header starts with the venue's other working resources as pills (`TrackPills`, each with its type icon; left out with one), so moving from Court 1 to Court 2 is one press.
  - **Header** (`ResourceHero`, `tt-surface`, `tt-glow` in the place hue): the resource's photo or a line drawing of its type (`VenueScene`), the type with its solid tile, the name large, and its slot length and start interval as pills; a grey Turned off pill when it is. On the right **Open the calendar** (solid teal while the resource is working) and **Block this resource** (those who may). Under it three tiles of one height (`FactTile`): Prices ("LKR 3,500–6,000", or the one price), Blocked Times ("Next Thu 3 Dec", "Blocked now", "Nothing blocked") and Photos; each scrolls its part into view and flashes it (`Spot`). On a narrow header the picture shrinks to a square beside the name instead of sitting on top. Tile values may wrap to a second line rather than be cut.
  - **Prices** (main column, money hue): first the **default price** as a pill stepper (− LKR 4,500 +): each press moves one round step (500 around 4,500, 50 around 600), and the number can be typed. A changed price tints the pill amber with "Not saved yet", **Save price** and **Cancel**; a saved one flashes green. Then **the week** (`PriceMap`): Monday to Sunday down the side, the venue's opening hours along the top, each stretch shaded in the money hue, deeper the dearer, with its price written on it when there is room, closed hours striped grey, today's row outlined in teal with a red line at now. Rows uncover themselves one after another (`tt-reveal`). The legend lists each price, cheapest first, the default marked. Pointing at a stretch lights its rule (or every default stretch) and fades the rest. While the default price is being changed the week shows the new price at once. Then **Add a Price Rule**, placed right under the week so the rule being made is drawn on it as it takes shape: a dashed teal outline over its days and hours that shows its price shade once picked, red and striped while it overlaps another rule. It asks, one at a time (`StepFlow`): which days (Weekdays, Weekend, Every day, or the seven days as big toggles), what hours (Morning, Daytime, Evening, All day with their times, already set to the first that is free on those days, or a two-thumb track over the opening hours that moves on the Start Interval, with other rules on those days drawn faintly on it; an overlap names the rule, "Overlaps Sat, Sun 18:00–22:00", and **Next** shakes instead of moving on), and how much (round prices around the default and those other rules charge, each with "+1,500" or "−500" beside it, or **Other** to type one). After adding, the flow folds, the rule's stretches flash and its card lands. Last, **the rules** as cards in a grid: a tile in the rule's own shade, the price large with its difference from the default, the seven days as letters (its days filled) and the hours with their length. Pointing at or focusing a card lights its stretches on the week. Owners and Managers delete from the card.
  - **Blocked Times** (side column, plain hue): first **the next two weeks** as fourteen columns, each a day from the week's earliest opening (top) to its latest closing (bottom), its open hours tinted, its blocked parts as solid slate bars, closed days striped and today's column marked in teal with a red line at now. Pressing a day with a block flashes its rows; pressing a free day (those who may block) opens the block window on that day, and a + shows on hover. Then the blocks as rows: the date page, the hours ("10:00–24:00" for one that runs to closing), a "Blocked now" pill with a breathing dot while it runs, a little bar of the day with the blocked part, the reason, and **Unblock**. A block of several days says "3 days". The section ends with the dashed **Block this resource** line.
  - **Block this resource** opens a window that asks one thing at a time: which day (the next 14 days as tiles, days the venue is shut striped and not pressable, days that already have a block marked with a dot, **Another date** for later), when (**Some hours**, **Whole day** or **Several days**; some hours starts at two hours from opening, or from the next start today, with Morning, Afternoon, Evening and a two-thumb track over that day's opening hours; the day's bookings that hold slots sit on the track in their state's colour and other Blocked Times striped, so a free stretch is easy to see; several days asks for the last day as tiles and blocks from the first day's opening to the last day's closing), then why (Maintenance, Private event, Coaching, Tournament, Cleaning, or **Other** to type; a reason is optional) above a striped summary card and **Block**. A booking in the way is named with its customer's avatar and time in a red box ("A booking holds this time"), as are an overlapping block and a time already past, and **Next** shakes instead of moving on (VEN-07). Should the API still refuse, its message shows above **Block**. After blocking, the window closes and the row lands.
  - **Photos** sit under Blocked Times in the side column, so on a phone the order is header, Prices, Blocked Times, Photos.
  - Front Desk reads everything (the price stepper becomes the plain price) and sees no add, delete or unblock.

**Saving.** Fields of one record change only when the user presses Save; a change not yet saved shows an amber dot. Anything that is a record of its own (a payment, a Blocked Time, a photo) takes effect at once from its own button.

## 10. Where things live

| What | Where |
|---|---|
| Colour, surface, motion tokens and keyframes | `packages/ui/src/theme.css` (shared); console-only looks in `apps/console/src/styles/globals.css` |
| Brand accent shared with the portal | `packages/ui/src/theme.css` |
| Sidebar (`Sidebar`), shell (`AppShell`), page frame (`PageLayout`) | `apps/console/src/layout/` |
| Nav items, their hues and icons | `apps/console/src/config/nav.ts` |
| `LoadingButton`, `IconAction`, `FactTile`, `NextForm`, `TimeTrack` (with `trackPercent`), `useElementWidth`, `SkeletonRows`, `SkeletonLine`, `SkeletonCards`, `TopicTile`, `StatePill`, `StateDot`, `BackLink`, `Collapse`, `Section`, `EmptyLine`, `EmptyState`, `Rows`, `Row`, `AddSlot`, `CardGrid`, `CardCell`, `AddCard`, `CARD_LINK`, `SummaryTiles`, `StateChips`, `FormModal`, `SmoothHeight`, `usePresence`, `DateStub`, `ChoicePills`, `TogglePills`, `RecordHeader`, `CentredPanel`, `BrandMark`, `MoneyLine`, `HistoryTimeline`, `RecordHistory`, `CountUp`, `ChannelLabel`, `Avatar`, `TrackPills`, `DaysRing`, `AnswerLine`, `CustomerPicker`, `StepFlow`, `PresetPills`, `Spot`, `TypeCounts`; hue and tone names in `look.ts`, resource type icons in `resourceLook.ts`, booking state tones and icons in `bookingLook.ts`, membership ones in `membershipLook.ts`, History's in `historyLook.ts`, each Channel's icon and name in `channelLook.ts` | `apps/console/src/components/` |
| `TwoColumns` (a record page's wide and side columns) | `apps/console/src/layout/PageLayout.tsx` |
| Text | `apps/console/src/i18n/en/` |

## 11. A screen is done when

- Every colour on it is a hue or a tone from §3, from a token.
- Everything that loads shows a skeleton shaped like its content, and every button that starts work uses `LoadingButton`.
- Every pressable thing has hover, pressed and focus looks (§8), and every icon-only button has a tooltip.
- Each effect from §6 that applies plays once, and with reduced motion the content still appears.
- No sentence on it could be replaced by structure, an icon or a colour.
- It works at phone width with the sidebar as a drawer.
- It ran locally with demo data and the user approved the look.

## 12. Left out on purpose

| Idea | Why not |
|---|---|
| Dark mode now | Half the colour and testing work; tokens make it a later addition |
| An animation library | CSS and View Transitions cover every effect in §6 |
| Breadcrumbs | The sidebar is the root; detail pages get one back arrow |
| A table view beside the cards | Each list has one view: cards. A table toggle comes only when a list grows long enough to need it |
| Edge stripes (a coloured bar down one side) | Turned down by the user; tints, tiles and outlines carry colour |
| Group headings in the sidebar | Space and a line separate groups; fewer words |
| Long placeholders and help text | Structure explains; a search box says "Search" |
| A centred spinner while content loads | Skeletons keep the layout still |
