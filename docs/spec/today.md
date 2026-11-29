# Today

The Staff Console's first page. Decided with the user on 2026-11-30 ([tickets D-79 to D-94](../../tickets/README.md#open-decisions)).

The rules below apply to every Today story (`TOD-*`):
- Today is the first page staff see after signing in, and the first row of the sidebar.
- It is one page for every role. A part shows only to the roles that may use what it shows; it is hidden, not greyed out.
- It covers every venue I work at. With more than one, venue pills narrow it to one, and the console remembers my choice.
- It changes live: something new slides in and something finished fades out, without reloading.
- Times are on the venue's clock.
- Order of importance, top to bottom: Get set up, Needs you, Shortcuts, Now and next, then the numbers. On a phone, Needs you comes before the Shortcuts.

## TOD-01 Needs you
As **Staff**, I want to see what is waiting for me, so that no customer is left waiting.
- Three groups, each shown only when it has something in it:
  - **Receipts to check**, oldest first, with the amount and how long each has waited.
  - **Balances to collect today**: confirmed bookings starting today that still have a Balance, soonest first, with the customer, the time, the resource and the amount.
  - **Memberships with money owed**: active memberships with a Balance, with the customer, the plan and the amount.
- Each group shows its count and at most 3 items, plus "+ N more" that opens the full page.
- Pressing a receipt opens it in Receipt checks. Pressing a Balance opens the booking's details over Today, with **Record cash** ready. Pressing a membership opens it with **Take cash** ready.
- Given something is dealt with, then its row fades out and the count drops.
- Given nothing is waiting, then the section shows one green "All clear" line.
- Bookings waiting for payment aren't listed: they expire on their own.

## TOD-02 Shortcuts and a quick walk-in
As **Front Desk**, I want the counter's common jobs one press away, so that I serve a customer without hunting for the page.
- Shortcuts: **Walk-in booking**, **Check in** (only with a venue that has a gym) and **Sell a membership** (only where plans are on sale). Each shows only to roles that may do it.
- **Check in** opens the Check-ins page. **Sell a membership** opens the sell form over Today, and closing it returns to Today.
- **Walk-in booking** opens a window that asks one thing at a time:
  1. The type of resource, skipped when the venues on show have only one type.
  2. How long, as choices ("1 hour", "1½ hours", "2 hours") built from the slot lengths.
  3. When: the soonest free start times today as choices, each naming the resource it gets. **Another day** asks which day (the next 14) and shows that day's times.
  4. Who: a recent customer with one press, or part of a name or phone number to find them; a new phone number asks for a name (`BKG-04`).
  5. Payment: Paid in cash or Pay later, with the price and the Balance. Then **Book**.
- Each answered step folds into one line at the top ("Futsal · 1 hour · 18:30 Court 2"), and pressing it goes back to change it.
- Given nothing is free that day for that type and length, then it says so and offers a shorter length or another day.
- The booking is a Walk-in Booking with the same rules as `BKG-04`.

## TOD-03 Now and next
As **Staff**, I want to see who is playing now and who comes next on each resource, so that I can answer "is Court 1 free?" at a glance.
- One card per active resource, grouped under each venue's name when more than one venue is on show.
- **Now**: the customer, a bar that fills as their time passes, and the time left. An amber dot when they still owe a Balance.
- **Next**: the customer and how soon ("in 40 min"), with a state dot when it isn't confirmed yet.
- **Free**: "Free until 19:00", or "Free for the rest of today". Pressing it opens the quick walk-in (`TOD-02`) with that resource and time already picked.
- Given the venue is closed now, then its cards say when it opens and show the first bookings of the next open day, marked with that day.
- Pressing a booking opens its details over Today, as on the calendar (`BKG-05`).
- When a booking ends, the next one moves up into "Now".

## TOD-04 Today's numbers
As an **Owner**, I want the day's and the week's headline numbers on the first page, so that I see how things are going without opening reports.
- **Today so far**, for every role: today's bookings and today's check-ins (the check-ins only with a gym). Owners and Managers also see how full today is (`SUM-02`).
- **This week**, for Owners and Managers only: Money taken (`SUM-01`), How full (`SUM-02`) and Active memberships (`SUM-03`, only with a gym). Each shows this week's number so far, the change from the same days of last week (so a Tuesday is compared with last Monday and Tuesday, not a whole week), and one small bar per day.
- Weeks start on Monday, as in Summaries.
- **This week** also shows **Where bookings came from**: this week's bookings so far per Channel (`SUM-05`), each with its count and share. Only bookings that hold their time count: waiting for payment, waiting for a Receipt Check, or confirmed.
- Pressing a number opens that part of the Summaries page.

## TOD-05 Get set up
As a new **Owner**, I want to be walked through setting up my tenant, so that I can take my first booking.
- Steps: add a venue; add its resources; add bank details or turn on Pay at Venue at every venue (`VEN-03`); invite staff (optional).
- Each step shows whether it's done and has a button that goes to where it's done, with the form already open. A step ticks itself off when it's done.
- Given every required step is done, then the card folds away and doesn't come back.
- Given a tenant was already set up before its Owner first opened Today, then the card never shows.
- Only Owners see it, at the top of Today.
- Given nothing can be booked yet and no venue has a gym, then Today shows only the card (or, for other staff, one "No resources to show yet." line), not a page of empty sections.
