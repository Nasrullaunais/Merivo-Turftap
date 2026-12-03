# Customer Portal design

How the Customer Portal looks and moves. Customers are not staff: the portal is bold, photographic and sporty, and each screen leads to one thing to press. It shares only the motion tokens and state tones with the console (`packages/ui/src/theme.css`); colours, type and page shape are its own and live in `apps/portal/src/styles/globals.css`.

Status: redesigned 2026-12-01 (cobalt and volt, photos, floating relics). §1 to §5 are the new system. §6 to §10 describe each flow's behaviour; their looks follow §1 to §4.

## 1. Character

### Three colours

| Role | Name | Value | Used for |
|---|---|---|---|
| Dominant | Cobalt | `#0A2470` (`--tt-cobalt`, deep `#061545`) | Every band, the top bar, the dock, the footer, headings on light pages, chosen states that must feel solid. |
| Primary | Sky | `#2F7BFF` on cobalt (`--tt-sky`); `#1F66F2` with white text (`--accent`, AA) | What can be pressed or picked on light pages: icons of sports, links, chosen chips, slot tiles' highlight. |
| Bold | Volt | `#E3FF3C` (`--tt-volt`) | **The one thing to press on a screen** (`tt-volt-button`), the current item in the nav, small marks on cobalt (outlined step numbers, a price to notice). Never text on a light background. |

- Light pages are `--tt-canvas` `#F2F5FC` (a faint cobalt tint), cards are white, text is ink `#0B1B45`, quiet text `#56618A`. Shadows are tinted cobalt.
- State tones stay as in the console (green good, amber watch, red bad, grey off), except "being checked", which is teal here (`--tt-tone-busy`), because blue means "press me".
- Hues of kinds collapse into the three colours: sports and bookings are sky, the gym and money are cobalt. No orange, purple or pink anywhere.

### Type

- **Big Shoulders Display** (`tt-display`, Tailwind `font-display`): stadium lettering for page titles, section headings, venue and sport names, and every big number a customer reads (times, prices, the countdown). Tight, 0.88 line height, tabular figures. Page titles and the home headline are upper case; section headings are sentence case.
- **Archivo** (`font-sans`) for everything else. Buttons are 700 weight, slightly wide (`font-stretch: 110%`).
- Scale: home headline 4.6rem phone / 9rem wide; page title 2.75rem / 4.5rem; section heading 3rem / 3.75rem; card title 2.25rem; body 1rem; small 0.875rem.

### Photos (`components/photos.ts`)

- Fourteen free Unsplash photos (Unsplash License) ship in `src/assets/photos/`, about 1.2 MB, loaded lazily except the hero.
- On cobalt they are **toned**: greyscale, blended by luminosity into cobalt (`tt-band-photo`), under `tt-band-shade` (cobalt deepening to the bottom, a sky glow top right, a faint volt floodlight top left) and film grain (`tt-grain`).
- **A venue's or resource's own photo always wins** and keeps its true colours (`tt-band-photo-true`, `PhotoFill`), so a stock pitch never pretends to be the venue's.
- Picture cards (`PhotoFill`) bloom from toned to full colour while hovered.

### Relics (`components/Relic.tsx`, `RelicField.tsx`, `relicLook.ts`)

Sports things drawn in SVG with light from the top left: football, cricket ball, table tennis paddle and ball, 8 and 9 pool balls, kettlebell, stopwatch, cone. **What floats comes from what the business offers** (`relicsFor(offers)`): a pool hall gets pool balls; the stopwatch (booking a time) is always among them.

- `RelicField` places them in slots (`HERO_SLOTS`, `BAND_SLOTS`): far ones are smaller and slightly blurred, near ones larger and sharp. They fly in once from the side they sit on, spinning, float gently for about 5 seconds, then rest at the end of a swing. Where the browser supports scroll-driven animation they drift up at their own depth as the page scrolls.
- A relic can also sit on the corner of a card, hanging over its edge, and spin a little when the card is hovered.
- Relics never cover text: fields sit right of the words on wide screens and above them on phones.

## 2. Page anatomy

- **Every page opens with a cobalt band** (`components/PageBand.tsx`): a toned photo (the place's own when it has one), relics on the right, an optional back link (`BackLink onBand`), the title in scoreboard letters, and one line or a few pills under it.
- **The sheet** (`tt-sheet`): the page's content sits on a light sheet with 2rem rounded top corners that rises 2rem over the band's bottom edge. Content is `max-w-5xl` (the home page `max-w-6xl`), 16px side padding.
- **One focus per screen**: at most one volt button in view. Other actions are quiet (white or ghost buttons, links).
- Every page draws its own band and sheet; `Shell` adds only the top bar, the footer and the dock. An address that leads nowhere shows `NotFoundPage`.
- **Top bar** (`layout/TopBar.tsx`): the tenant's initials on a volt square and its name in scoreboard letters (POR-01). It is see-through over the first band and turns to cobalt glass as the page scrolls (`tt-bar`). From 640px it holds **Home** and **My bookings**; the current one has a volt icon and a volt line under it.
- **Dock** (`layout/BottomNav.tsx`, phones): a floating cobalt pill above the bottom edge, with a glass pill that springs to the current section, its icon in volt as in the top bar, so the page's own volt button stays the only volt shape. Bars pinned to the bottom sit above it (`--tt-nav-space`).
- **Footer**: deep cobalt with grain, the tenant's name and "Bookings by TurfTap".
- Pages over about 300 lines are split as in frontend.md.

## 3. Motion

- **First load, one orchestrated moment**: the band's photo settles from a zoom (`tt-photo-settle`), title lines slide up from behind their own edge (`tt-line`, 110ms apart), the line under it rises (`tt-arrive`), relics fly in one after another, and the volt button lands last with one ring of light (`tt-volt-arrive`), so the eye ends on it.
- **Scrolling**: sections further down rise once as they enter (`tt-reveal`, scroll-driven, no script). Nothing else moves on its own except floating relics and breathing dots, and those stop after about 5 seconds: endless motion keeps the graphics card busy the whole time a page is open.
- **Every press and hover answers**: cards lift 6px and deepen their shadow; photos bloom to colour; arrows slide or turn; icon tiles tilt and fill with volt; buttons press to 97%. Focus rings are volt on cobalt and sky on light.
- Changes inside a page keep the console's vocabulary (`tt-collapse`, `tt-leaving`, View Transitions for slots).
- `prefers-reduced-motion`: no flying, floating, drifting or reveals; smooth scrolling is off; everything is simply there.

## 4. Status pages (`components/StatusPage.tsx`)

One layout for every "can't open" case. It has no top bar, so it is a full cobalt scene of its own: the floodlit stadium toned in, film grain, and two relics left lying about (one near and sharp, one far and blurred). In the middle a white badge with the icon in the tone's colour, lit from behind in that tone, drops in with a small spin and sends two rings out once; then the title in upper-case scoreboard letters slides up, one sentence, the address the customer opened as a glass pill (`tt-address`), and "Bookings by TurfTap" at the bottom. Its utilities (`tt-status-mark`, `tt-status-wave`, `tt-address`) live in `styles/mine.css`, beside the light-page status badge (`tt-status-badge`, `tt-status-ring`, `tt-status-glow`) that other pages use.

| Case | API reply | Tone | Icon | Relics | Action |
|---|---|---|---|---|---|
| Venue not found (`POR-01`) | 404 `tt_plt_001` | off (grey) | `MapPinOff` | cone, football | none |
| Not available (`PLA-03`) | 403 `tt_plt_010` | watch (amber): it may come back | `CalendarOff` | stopwatch, cone | none |
| Couldn't connect | anything else | bad (red) | `WifiOff` | football, stopwatch | volt **Try again** |

## 5. The home page (`/`)

The business's own front page, top to bottom:

1. **Hero** (full screen): the floodlit stadium toned in cobalt, relics of what the business offers, "BOOK NOW. PLAY TONIGHT.", one line built from real data ("Table tennis, pool and the gym at Demo Sports, in Kandy and Colombo."), the volt **Find a time** (scrolls to the sports), and **Free today**: a glass card per sport with its next free time big, "+15 more today", opening that court or table on today.
2. **What are you up for?**: a tall photo tile per sport and the gym, its relic on the corner, the lowest price ("From LKR 3,500 / hour", "Plans from LKR 5,500") and how many venues have it. A sport at one venue opens it directly (its one court, its sport page or the gym); at several it filters the venues below (`/?offer=`, scrolled to them).
3. **Where to play**: the filter chips (the chosen one cobalt with a volt icon) and a picture card per venue: open status, name, address, a chip per sport and the gym.
4. **Booked in three steps** (cobalt band): outlined volt numbers 1 2 3 with **Pick a time**, **Pay by bank transfer** (or **Pay at the venue** when every venue takes payment there) and **Play**.
5. **Join the gym** (only with a gym): a rounded photo band with the lowest plan price and the volt **See the plans**.
6. **Your next game is a tap away.** with **Find a time**, then the footer.

## 6. Browsing and picking a time (T28)

The customer goes **venue → sport → court or table → day → how long → time → Book**, one choice per step, all by tapping. A step with only one choice is skipped. The gym is kept apart from what is booked by the hour: it has its own card and its own page (§10).

| Page | Address | What it shows |
|---|---|---|
| Home | `/?offer=` | §5. The chips narrow the venues to one sport or the gym (in the address, so Back keeps it). A venue card opens the venue; a chip goes straight to that sport (or its one court or table) or the gym. |
| Venue | `/venues/$venueId` | The band: the venue's own photo in true colour (a toned stock photo of its first offer without one), relics of what it offers, **‹ All venues**, the name in upper-case scoreboard letters, the address with a volt pin, the description, the open pill and **Call** as a ghost button. Then **Book a time**: a tall picture card per sport, and **Join the gym**: one wide gym card that opens the gym's page. A gym with nothing to rent shows its passes right here. A venue with nothing at all shows a "Nothing to book yet" panel. |
| Sport | `/venues/$venueId/sports/$sport` | The band: **‹ venue**, the sport's name, "From LKR 3,500 per hour" with the price in big volt numerals, and the free-today pill. Then "Pick a court" or "Pick a table": a picture card for each. A sport with one court or table goes straight to it. |
| Resource | `/resources/$resourceId?date=` | The band: **‹ venue**, the court's or table's name, its price range in big volt numerals ("LKR 4,500 – LKR 6,000 per hour") and the free-today pill. Then the sheet with the day strip and the day's slots. The chosen day is in the address, so Back keeps it. |
| Book | `/book` | The confirm step (§8). |

- **Bands** (`components/PageBand.tsx`): every browse page opens with one, its words arriving as in §3. While the venue or resource loads, `BandSkeleton` holds the same shape, so nothing jumps; relics arrive only with the real band, so they never change kind mid-flight. On phones a few small relics float beside the back link.
- **Picture cards** (`components/PictureCard.tsx`): tall photo cards with 1.75rem corners. The court's own photo in true colour, or a toned stock photo that blooms to colour on hover (`PhotoFill`); neighbouring courts alternate between the sport's two stock photos. The sport's relic hangs off the top right corner (each court of a sport gets a different one). A glass chip top left says how many there are ("2 courts", "1 table"). At the bottom: the name in scoreboard letters with a glass arrow beside it, "From LKR 500 / 30 min" with the price in volt numerals (`ScorePrice`), then the rest of today. On hover the card lifts 6px, the photo blooms, the arrow turns volt with a quarter turn, the relic spins and today's free bars light volt. A lone sport card spans the sheet and puts today beside its name.
- **The rest of today** (`components/TodayStrip.tsx`), on the venue's clock and refreshed every minute: a line with a tone dot, "Free from 4:30 PM" (green), "Only 2 left today" (amber, at 3 or fewer), "Fully booked today" (red) or "Book for another day" (grey); then one bar per start time left today, tall and white when free, low and dim when taken, rising in one after another; under it the first start and the closing time. A sport's card merges its courts: a start time is lit when any court is free then.
- **Pills on bands** (`components/GlassPill.tsx`, cobalt glass): "Open now · until 10 PM" (green, breathing), "Opens at 6 AM" (amber), "Closed now" (grey), and on sport and resource bands the same free-today words as the strip.
- **Sheet motion**: the section heading rises at 300ms, then the cards one after another from 380ms, 90ms apart, so they land after the band's title and line. The gym card lands last.
- **Not found** (`NotFoundPage`): a band with the reason as its title, one line and the volt **See all venues**. Inside a page that already has a sheet, `NotFoundPanel` says the same on a white card under a floating cone.

Picking a time looks like a scoreboard and a matchday ticket. Its looks live in `src/styles/slots.css`. **Hatching means out of play** everywhere in it: taken slots, shut days and the day panels.

- **Headings**: "Pick a day" and "Pick a time" in scoreboard letters, cobalt; under "Pick a time" the full date, and on the right a pill with how many are free, or "Fully booked" in amber.
- **Day strip** (`components/DateStrip.tsx`, also the gym's start day): today and the next 30 days (D-06), on the venue's clock, as tall white fixture chips: the weekday ("Today" first), the date in scoreboard numerals, the month on the first chip and the 1st. A **cobalt puck** sits under the chosen chip and glides to the next one picked, with a small overshoot; on it the weekday turns volt. A weekday the venue doesn't open is hatched with its number struck through; a Closed Date is the same with a red dot. The strip fades out at its edges; round arrows to scroll it appear from 640px. Chips lift and take a sky outline on hover.
- **Slots**: grouped into Morning, Afternoon and Evening (a sky icon tile, the name in scoreboard letters, a hairline to the edge), three across on phones, four from 640px, six from 1024px. Each free tile is white with the start time in scoreboard numerals ("6:30" big, "PM" small; the Staff Console keeps 24-hour) and its own price in sky under it (a Price Rule's price where one applies). On hover it lifts, takes a sky outline and the time turns sky; it presses to 95%. A taken tile is hatched grey, its time struck through, "Taken" under it, and can't be pressed. Slots that already started are left out. Tiles rise in one after another until the first pick.
- **Picking**: each tile is a start time with the price of one slot. Tapping one opens it into a full-row **ticket**: solid cobalt with a sky glow, the day in sky, start → end in big scoreboard numerals, and under them − and + either side of the length ("2 hours") and **one piece per slot up to the online limit**: the chosen pieces lit white, the rest outlined, the next one hatched when that time isn't free. So the limit and the reason + is off can be seen, and a line under it says them too: what + does, that the time right after isn't free, or that the online limit is reached (the resource's Longest online booking; Staff make longer bookings). A perforated line with a notch at each end tears off the **stub**: the server's total in scoreboard numerals and the volt **Book**, the page's only volt button, which lands with one ring of light. The stub sits under the times on phones and to the right from 640px; from 1024px − and + sit beside the times. × is in the top-right corner and turns as it is hovered. + adds one slot and the start times the ticket now covers merge into it; − lets them go. + asks the server whether one more slot is free (`slots=` one and two more, so the answer is already there after a press); while it waits it looks ready but ignores presses, so it never flickers. × puts the ticket back as a tile. Tapping another tile moves the ticket there at one slot.
- **Book**: pressing it plays a short press: a volt light sweeps across the ticket, the button pulses and its arrow leaves and comes back, then the next page opens (at once with reduced motion).
- **Book bar**: a cobalt bar floating just above the phone dock (`--tt-nav-space`), or near the bottom edge from 640px. It rises and grows in only while the ticket is scrolled out of view, with ×, the times in scoreboard letters, the day in sky and the total, and the volt Book, so there is never more than one Book on screen.
- **Merge motion**: picking, +, − and × run inside a View Transition (`lib/motion/viewTransition.ts`), which tags `<html data-glide>` with the kind of change. Each tile has its own `view-transition-name`, so tiles glide to new places, the tapped tile opens into the ticket, and merged tiles slide up into it. The top bar, the dock and the Book bar have names too and sit above the moving tiles. Taps go through during the motion. With reduced motion, or a browser without View Transitions, the change happens at once.
- **A day with nothing to pick** shows one hatched panel instead of the slots, with a badge in the tone of why and the title in scoreboard letters: red "Closed" with the Closed Date's reason, grey "Not open on this day", or grey "No more times today".
- Changing day slides the new slots in from the side of the day picked.

## 7. Signing in (T29)

Sign-in comes only when it is needed: pressing **Book** on a time. The whole screen is the band (`features/sign-in/SignInScene.tsx`): a toned photo, relics of what the business offers on both sides (peeking around the card on phones), and one frosted cobalt card in the middle asking one question at a time, the field focused so the keyboard is already up.

1. **Phone** (a volt phone tile, tilted): "WHAT'S YOUR PHONE NUMBER?" in scoreboard letters, why it's asked, one large white field with a volt ring, and the volt **Continue**. A quiet line says it is the test sign-in until real codes arrive (T42).
2. **Name** (a volt person tile), only the first time this tenant sees the phone: "WHAT'S YOUR NAME?", prefilled when the name is already known. Above the field, a glass row with the phone as people write it ("077 123 4567") and **Use another number**, which goes back to step 1.

Each step rises in as the last one leaves. Between them a quiet "Signing you in" line shows while the record is looked up. Afterwards the customer lands back on the page they came from, with their chosen time still in the address.

## 8. Booking and paying (T30)

After **Book** the customer goes **confirm → transfer → send the receipt**, one page each, nothing typed.

| Page | Address | What it shows |
|---|---|---|
| Confirm | `/book?resourceId=&startsAt=&count=` | "Check your booking": the ticket, then a card with the price bar, the steps and one **Confirm booking**. Side by side from `lg`. |
| Booking | `/bookings/$bookingId` | How to pay while the booking waits for payment; afterwards, where it stands. T31's "send receipt" opens this page too. |

- **Ticket** (`components/BookingTicket.tsx`, parts in `TicketParts.tsx`): what is booked, drawn as a matchday ticket. On top the court's own photo (else the sport's stock photo, toned) with a glass sport chip, the name in scoreboard letters and the venue. Then **Day** and **Length** as printed fields, and the start and end times on cobalt split-flap tiles ("12:00" with a small "PM") joined by a sky bar; a changed time flips down into its tile. A perforated tear with a notch at each end, then the cobalt stub: the customer's initial on volt, their name and a bar code made from the booking's own details. On the Booking page the state rides on the photo as a glass pill. Both pages use it.
- **Price card** (cobalt, the page's focus): "PRICE" and the full price in big scoreboard numerals, then one bar split by what is paid when: a volt part with the share ("50%") for now and a hatched part for at the venue (all one part at a Pay at Venue venue). Under it **Pay now** (volt label) and **At the venue** with their amounts. The amount uses `amountDueOnline()` from the contract, the same rule as the API. Then the steps and the volt **Confirm booking**. On phones the card comes under the ticket; from `lg` beside it.
- **Steps** (`components/Journey.tsx`): round icon stops joined by a line, **Confirm → Transfer → Receipt → Booked** (Pay at Venue: **Confirm → Booked → Pay there**). Done stops are cobalt with a tick and a solid line; the current one is filled sky (white on cobalt) and breathes twice; later ones are outlined with a dashed line. Transfer carries a glass pill with the Payment Time Limit ("24 hours").
- **Time gone**: if the time is no longer free (when the page opens or when Confirm is pressed), the customer goes back to the time list on the same day, and a red "That time isn't free any more" panel shakes in. The time list asks the server again.
- **One booking waiting already**: Confirm is replaced by an amber panel with **Open that booking**.
- **Waiting for payment** (`features/pay/WaitingForPayment.tsx`): the band's title is the ask ("Send LKR 2,250 to confirm"); under it a dark glass board with "LEFT TO PAY", the time in big volt scoreboard numerals ("23h 59m", "18:42" under an hour), the deadline on the venue's clock ("By 9:06 PM, Wed 2 Dec") and a bar along its bottom that drains; all of it turns red in the last 5 minutes. On the sheet: the steps, then one card per step, each with its number as a tall outlined numeral:
  1. **Transfer the money**: "Tap any line to copy it", the amount on a pale row, then the bank details as a cobalt bank card with a volt chip: bank, account number big and spaced, account name, branch. Every line copies itself with one tap (the account number and amount as digits only); a "Copied" tick pops in. With no bank details, an amber line gives the venue's phone.
  2. **Send the receipt**: a dashed sky drop zone with a receipt tile, "Choose your receipt" in scoreboard letters and a cobalt **From your photos or files** (JPG, PNG or PDF up to 5 MB); it also takes a dropped file. A wrong type or a file over 5 MB is refused before upload with a red line that nudges in. A good file shows large above its name, with × and the volt **Send receipt**.
  From `lg` the ticket sits in a sticky column beside the steps; on phones it comes last.
- **Afterwards** (`features/pay/Outcome.tsx`) the band holds the state's badge (rings spread from it, volt for good news), the title and one line: "Receipt sent" (the venue checks it), "You're booked" (with "Pay LKR 2,250 at the venue." when money is left), "The time to pay ran out" with the volt **Book again**, "This booking was cancelled". The steps (for "Receipt sent" and "You're booked") and the ticket sit on the sheet. When the countdown reaches zero the page turns to "ran out" at once and asks the server again.

## 9. My bookings (T31)

| Page | Address | What it shows |
|---|---|---|
| My bookings | `/me?show=upcoming\|past\|memberships` | A cobalt band with a hello and the switch, then one list on the sheet. Signing in comes first. |

- **Band** (`MineBand.tsx`): the floodlights toned in, "MY BOOKINGS", and one line built from the data: "Hi Amaya." then "A booking is waiting for your payment.", "Your next booking is tomorrow at 9:00 AM." (today / tomorrow / on Thu 3 Dec) or "Ready when you are." The relics are the sports this customer books (and the kettlebell with a membership), else everything the business offers; they fly in once the lists are known and never swap afterwards. On phones they sit beside the title, never over the line under it.
- **Switch**: **Upcoming**, **Past** and **Memberships** on a dark glass track on the band. A volt pill springs (a slight overshoot) to the chosen one, whose words turn cobalt. Upcoming and Memberships carry a count (live bookings, active memberships): cobalt with volt figures on the chosen tab, white on the others. Memberships shows only when a venue has a gym or the customer has one. The choice is in the address, so Back keeps it; the new list slides in from the side of the tab picked.
- **Order**: the booking to look at now comes first and largest: one waiting for payment, else the soonest still to come. The rest follow by time, two across from 768px, then **Cancelled or expired**, a quiet group at the end of Upcoming.
- **Lead ticket** (cobalt): the resource's own photo, else a stock photo of the sport toned in, under a cobalt shade and blooming to colour on hover, the sport's relic hanging over the top right corner and turning when the ticket is hovered, a glass calendar leaf, the resource's name in scoreboard letters, the venue, the times big ("7:00 PM → 9:00 PM", the arrow in volt), the state pill and the length. From 768px it is one wide ticket with a stub on the right, torn by a dashed line with a notch bitten out of each edge; on phones the stub is underneath. Its action, when there is one to do, is **the page's only volt button** and lands last.
- **Ticket** (white): a solid cobalt calendar leaf (day big in scoreboard letters, the month in volt), the resource's icon and name, the venue, the times in cobalt scoreboard numerals, the state pill and the length. Started, cancelled and expired ones have a quiet pale leaf and fade. The top part opens the booking's page, lifts on hover and fills its arrow with sky. Under the tear, what the customer can do now:
  - Waiting for payment: the time left to pay (amber, red in the last 5 minutes), **Cancel** and **Send receipt** (volt on the lead ticket, sky elsewhere), which opens the booking's page (§8).
  - Waiting for receipt check: "The venue is checking your receipt" in teal and **Call** with the venue's phone.
  - Confirmed: green "Paid" or "LKR 4,500 to pay at the venue", then "Free to cancel until 6:00 PM, Sun 29 Nov" and **Cancel**. After the Cancellation Cut-off the line says why it can't be cancelled here and **Call** replaces Cancel (`BKG-06`).
  - Started, cancelled, expired and past bookings have no stub.
- **Cancel**: a red question folds open inside the ticket (in the stub on a wide lead ticket, so the ticket's face doesn't move): a red tile, "Cancel this booking?" in scoreboard letters, that the time goes back for others, what was paid ("Any refund is arranged with the venue"), **Keep it** (focused) and **Yes, cancel**. When it lands, the ticket glides down to **Cancelled or expired** and the next booking becomes the lead. If the server refuses, its message shows as a toast and the list reloads.
- **Past** loads 20 at a time, latest first, with **Show older bookings**; nothing played yet shows a quiet white panel.
- **Membership pass** (cobalt while it is live, white and faded once it has ended): the gym photo toned in, a kettlebell on the first pass's corner, the plan in scoreboard letters, the venue; an active one has "29 days left" big and a volt days-used bar (both amber from 3 days left, as in the console); then the state pill and "Thu 26 Nov → Fri 25 Dec". The top part opens the membership's page (§10). Under the tear: waiting for payment has the time left, **Cancel** (the same red question, "Cancel this membership?") and **Send receipt**; waiting for receipt check says so; active has "Renew now and the next one starts Sat 26 Dec." and **Renew**, or "Next one starts …" once renewed, or "Renew it at the desk" at a Pay at Venue venue (`MEM-04`). One action on the list is volt: paying for a membership first, else renewing one; the others are glass.
- **Empty Upcoming or Memberships**: an invitation, a small cobalt scene inside the sheet with a toned photo, two floating relics, "NOTHING BOOKED YET" (or "NO MEMBERSHIPS") and one volt button: **Find a time** (the sports on the home page) or **Find a gym** (the venues with a gym).
- **Loading**: a cobalt block shaped like the lead ticket or pass, then two white tickets.

## 10. Buying and renewing a membership (T32)

The customer goes **venue → gym → plan → start day → Buy → transfer → send the receipt**, all by tapping.

| Page | Address | What it shows |
|---|---|---|
| Gym | `/venues/$venueId/gym` | The band: **‹ venue**, "GYM", "at Cue Club Kandy" and the open pill. Then **Gym memberships**: one pass per plan on sale. A venue whose only offer is the gym shows these on the venue page instead. |
| Buy | `/plans/$planId?startsOn=` | The band: **‹ venue** and "Start your membership". On the sheet: "When do you want to start?" with the day strip, the membership drawn as a ticket, then the cobalt price card with the price, "Paid in full by bank transfer", the steps and the volt **Buy membership**. Side by side from `lg`. Signing in comes first. |
| Membership | `/memberships/$membershipId` | How to pay while it waits for payment; afterwards, where it stands. Counts as My bookings in the nav. |

- **Passes** (`features/plans/GymPlans.tsx`): each plan is a cobalt gym pass with two notches and a dashed tear. Above the tear, the plan's name and its length as a big outlined volt number ("3 months"); below it, the price in scoreboard numerals, the cost a day ("LKR 156 a day") and a glass arrow. The cheapest a day is the **Best value**: its number is filled volt, it carries a volt "Best value" tag, glows volt and has a kettlebell hanging off its corner. On hover a pass lifts, a light sweeps across it, its number fills and the arrow turns volt. At a Pay at Venue venue a pass carries "Buy at the desk" instead of the arrow and doesn't open.
- **Start day**: the day strip from §6, today and the next 30 days, today picked. The chosen day is in the address, so Back keeps it.
- **Ticket** (`components/MembershipTicket.tsx`): the same matchday ticket as a booking's: the gym photo toned in with a "Gym" chip, the plan in scoreboard letters and the venue, then **From** and **To** as split-flap day tiles ("1 DEC", the weekday under) joined by a sky bar with the days it covers ("30 days"), and the cobalt stub with the customer's name. On the Membership page the state rides on the photo. Picking another day flips the tiles to the new dates. The last day uses `membershipLastDay()` from the contract, the same rule as the API (D-28).
- **Steps**: **Buy → Transfer → Receipt → Active**, with the Payment Time Limit on Transfer. A membership is always paid in full by transfer.
- **Renewing** (`MEM-04`): with an active membership of the same plan, the title is "Renew your membership" and the day strip is replaced by "Starts Sat 26 Dec: the day after your current one ends, so there's no gap." **Renew** on the My bookings card opens this page.
- **Instead of Buy**: an amber "This membership is waiting for payment" (blue "The venue is checking your receipt" while checked) with **Open that membership**, since one customer can't hold the same plan twice. At a Pay at Venue venue the plan cards carry a grey "Buy at the desk" pill and don't open, and the Buy page says "Buy this at the desk" (OQ-03).
- **Membership page**: the same pay steps as §8, with the membership's ticket beside them. Afterwards one panel: blue "Receipt sent", green "Your membership is active" with its dates, grey "The time to pay ran out" or "This membership has ended" with **Buy again**, grey "This membership was cancelled".
