# Bookings

## BKG-01 See free slots
As a **Customer** or **Staff**, I want to see which slots are free for a resource on a date, so that I can choose a time.
- I can also ask for a whole venue, one Sport, or every resource at once, such as "any court free tomorrow at 7?". Each slot says which resource it is for; turned-off resources and venues are left out, and staff limited to some venues only see theirs.
- I can ask for free slots only, and only those starting between two times.
- Free means: inside opening hours, not on a closed date, not blocked, not already booked, and not in the past.
- A booking may run across midnight when the venue is open then (D-111). Slots are listed on the date they start, so those after midnight belong to the next date (D-112). A booking that would run into a Closed Date isn't free.
- Bookings start on the resource's **Start Interval** (every 15, 30 or 60 minutes on the clock), whatever the opening time.
- Each free slot shows its price. A booking that runs into a Price Rule pays each part at the price in force then.
- Times are shown in the venue's time zone (`Asia/Colombo`).

## BKG-02 Book online
As a **Customer**, I want to book one or more back-to-back slots, so that I can play.
- Given I pick slots and confirm, when the booking is made, then it waits for payment and holds the slots for the venue's time limit.
- The server works out the price. The amount to pay now is the full price or the venue's advance.
- Given someone else books the same slot a moment earlier, when I confirm, then I'm told the slot was just taken.
- Given I already have a booking waiting for payment at this tenant, when I book again, then I'm told to pay for or cancel that one first.
- I can book up to 30 days ahead.
- Online I pick a start time, then make it longer one slot at a time, up to the resource's **Longest online booking** (`VEN-04`). The server refuses anything longer, from the Customer Portal or the Assistant. Longer bookings are made by Staff, who can book any length.
- Given the venue is **Pay at Venue**, when the booking is made, then it's confirmed straight away and I pay at the venue.

## BKG-03 Booking expires without payment
As an **Owner**, I want unpaid bookings to free their slots, so that slots aren't held forever.
- Given no Transfer Receipt arrives within the time limit, when the limit passes, then the booking expires and the customer gets a WhatsApp message.

## BKG-04 Walk-in booking
As **Front Desk**, I want to book for someone at the desk or on the phone, so that every booking lives in one calendar.
- I pick who it's for with as little typing as possible: one of the people booked most recently with one press, or a few letters of their name or phone number. Someone who has never booked can always be added: **New customer** is always in view, and a search that finds no one offers to add them, keeping what I typed. A new customer gives a phone number and a name. An existing customer is reused, and their name on record stays as it is.
- I pick how long from the lengths that are free from that start ("1 hour", "2 hours"), not a number to type.
- The booking is confirmed straight away, marked "paid in cash" or "pay later". Paid in cash records a cash payment for the full price, so nothing is left to pay; pay later leaves the full price as the balance.
- I can book any free slot, including later today and more than 30 days ahead. If someone else just took it, I'm told so, the same as a customer.
- It is recorded as made on the Staff Console (its **Channel**, `SUM-05`).

## BKG-05 Booking calendar
As **Staff**, I want a day and week calendar per venue, so that I can see what's happening at a glance.
- Each booking's state shows by colour and icon: waiting for payment, waiting for receipt check, confirmed, blocked.
- New bookings appear without refreshing the page.
- Only times that can still be booked offer a booking: a whole slot that hasn't started, starts on the resource's Start Interval, fits before closing and runs into nothing. Pointing at one shows the whole slot it would book.
- Each resource says what is on now ("On now · until 19:00") or how long it stays free ("Free until 18:00").
- **New booking** asks one thing at a time, as the quick walk-in does (`TOD-02`), starting on the day shown (today if that day has gone). After booking, the calendar moves to the booking's day.
- Given a booking's receipt waits for a check, when I open the booking, then I can check the receipt there without leaving the calendar. Receipts already accepted or rejected open there too, to look at, with the reason for a rejection.

## BKG-06 Customer cancels
As a **Customer**, I want to cancel my booking before the cut-off, so that someone else can use the slot.
- Given the start is further away than the venue's cut-off, when I cancel, then the booking is cancelled and the slots are free again.
- Given the cut-off has passed, when I try, then I'm told to contact the venue, with its phone number.
- Given my booking is still waiting for payment, then I can cancel it at any time, even after the cut-off.

## BKG-07 Staff cancels
As **Staff**, I want to cancel any booking with a reason, so that I can handle special cases.
- The customer gets a WhatsApp message with the reason.
- Once a booking has ended, only the Owner can cancel it, so a booking that happened isn't cancelled by mistake. Other staff see why Cancel is gone (D-116).

## BKG-08 Record a refund
As a **Manager**, I want to record a refund on a cancelled booking, so that our books show what we paid back.
- The refund itself is a bank transfer made outside TurfTap; we only record the amount and a note.
- Only an Owner or Manager records a refund, only on a cancelled booking, and never more than was paid for it.
- A booking moved to a cheaper time (`BKG-11`) can be refunded while it still holds its time, up to what was paid beyond its new price.

## BKG-09 Repeat series
As **Staff**, I want to book the same resource and time every week for a number of weeks, so that regular teams don't have to rebook.
- Every booking in the series is created up front and confirmed.
- The Advance for each booking is asked for by WhatsApp a set number of days before it (a venue setting, default 2), except at Pay at Venue venues. _What happens if it isn't paid in time is still open: OQ-01 in `tickets/README.md`._
- Given any week clashes, when I save, then I see which dates clash and can skip them or cancel.
- I can cancel one booking or the rest of the series.

## BKG-10 Reminder
As a **Customer**, I want a WhatsApp reminder 3 hours before my booking, so that I don't forget.

## BKG-11 Move a booking
As **Staff**, I want to move a booking to another time or resource, so that "can you move us to 8 pm?" takes one step, not cancel, refund, rebook and pay again (D-117).
- I can move a booking that is confirmed or waiting for payment, before it starts. Not one whose receipt waits for a check.
- It moves to a free time of the same length, on any resource of the same kind at the same venue. Its own time counts as free, so moving it an hour later works even when the two overlap.
- I pick one thing at a time, as for a walk-in: the day (the booking's own day to start with), then a free time, then I see the new price and confirm.
- The price is worked out again for the new time. If it is higher, the difference joins the Balance. If it is lower and more was paid than the new price, I'm offered "LKR … paid too much, record a refund?" (an Owner or Manager records it, `BKG-08`).
- A booking of a Repeat Series moves on its own; the rest of the series stays.
- The reminder (`BKG-10`) moves to the new time. The customer gets no message about the move.
- History records the move: the old and the new time and resource, and the price if it changed.
- Customers and the Assistant can't move a booking; they cancel and book again.
