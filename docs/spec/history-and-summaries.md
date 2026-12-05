# History and summaries

Decided with the user on 2026-11-29 ([tickets D-58 to D-72](../../tickets/README.md#open-decisions)). How History is stored: [ADR 0013](../adr/0013-history-in-one-locked-table.md).

## HIS-01 Every change is recorded
As an **Owner**, I want every change to my tenant's data recorded, so that I can answer "who did this, and when?" in a dispute.
- Every create, change, status change and delete is recorded: bookings, Repeat Series, payments, memberships, check-ins, customers, venues, resources, prices, Closed Dates, Blocked Times, photos, Membership Plans, staff and their roles.
- Each entry says what happened ("booking cancelled", "receipt rejected"), the old and new value of each field that changed, the reason when there is one, who did it and when.
- Who did it is a staff member, a customer on the portal, the Assistant acting for a customer, TurfTap itself (a booking expiring, a membership ending), or a Platform Admin. Later, an online payment provider joins this list.
- A staff member is named as their tenant names them, or by their phone number while they have no name (D-102).
- Given a customer's or staff member's name or phone number changes, then the entry says it changed but doesn't keep the old or new value.
- Nobody can change or delete an entry, not even TurfTap's own code. Entries are kept forever.
- Given a change fails, then nothing is recorded for it.

## HIS-02 A record's History
As **Staff**, I want to see the History of a booking, payment or membership I'm looking at, so that I can tell a customer what happened to it.
- It shows on the record's own page, newest first.
- Given I can open the record, then I can see its History. Staff limited to some venues see only their venues' records, as everywhere else.
- Customers don't see History.

## HIS-03 The tenant's History
As an **Owner** or **Manager**, I want one list of every change in the tenant, so that I can see what my staff and customers did.
- I can narrow it by person, kind of change, venue and dates.
- A Manager limited to some venues sees only those venues' changes, and none of the tenant-wide ones (staff, tenant settings).
- Each entry says which record it is about (for a booking: customer, resource and time), and pressing a booking, payment or membership opens it.
- Front Desk doesn't have this list.

## Summaries

The rules below apply to every summary story (`SUM-*`):
- Only Owners and Managers see Summaries. A Manager limited to some venues sees only those venues.
- I pick a period, then group by day, week or month, and by venue where it makes sense. Days follow the venue's time zone.
- A period is at most 13 months.
- The numbers are worked out when I ask, so they're always up to date.

## SUM-01 Money taken
As an **Owner**, I want to see the money taken per day, week or month, so that I can match it with my bank and till.
- Shown by kind: transfers, cash and refunds (refunds as negative amounts), and the total.
- A payment counts on the day it was accepted. Cash and refunds count on the day they were recorded. Example: a booking for Saturday, with a transfer sent Monday and accepted Tuesday, counts on Tuesday.
- Transfers waiting for a Receipt Check, and rejected ones, don't count.

## SUM-02 Bookings and how full
As an **Owner**, I want to see how many bookings we had and how full each resource was, so that I can see busy and quiet times.
- Bookings are counted by status, on the day they're played (D-77).
- How full = time held by bookings ÷ time that could be sold. Time that could be sold is opening hours, minus Closed Dates and Blocked Times. Each date counts the time on its own calendar date, so a booking across midnight counts its two parts on their two dates. Held means waiting for payment, waiting for a Receipt Check, or confirmed.

## SUM-03 Memberships
As an **Owner**, I want to see how memberships are going, per venue and plan, so that I know if the gym is growing.
- Active, new in the period, ending within 7 days, and renewed (bought before the same customer's current membership of that plan ended).
- Active and ending soon are counted on the last day of each day, week or month, or today for one still running (D-78).

## SUM-04 Receipt checks
As an **Owner**, I want to see how receipt checks are going, so that customers aren't left waiting.
- How many are waiting now, the average time from receipt sent to decision, the share rejected, and how many each staff member checked.

## SUM-05 Where bookings come from
As an **Owner**, I want to see which Channel my bookings and memberships come from, so that I know whether the Assistant and the Customer Portal are bringing customers.
- Every booking and membership records its **Channel**: Customer Portal, Assistant or Staff Console. TurfTap sets it from who made it; nobody can choose or change it.
- Bookings and memberships can be counted by Channel, as in `SUM-02` and `SUM-03`.
- Bookings and memberships made before Channels were recorded count as Customer Portal when they were online, and Staff Console otherwise.
- A new Channel can be added later without changing how these numbers work.
