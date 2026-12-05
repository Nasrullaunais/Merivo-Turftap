/** A date the venue's clock shows, such as "2026-12-25", needs no time zone of its own. */
const onDate = (options: Intl.DateTimeFormatOptions) => (date: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(
    new Date(`${date}T00:00:00Z`),
  );
const clock = (instant: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(instant));

const weekdayShort = onDate({ weekday: "short" });
const dayNumber = onDate({ day: "numeric" });
const monthShort = onDate({ month: "short" });
const fullDate = onDate({ weekday: "short", day: "numeric", month: "short", year: "numeric" });
const shortDate = onDate({ weekday: "short", day: "numeric", month: "short" });
const dayAndMonth = onDate({ day: "numeric", month: "short" });
const dayMonthAndYear = onDate({ day: "numeric", month: "short", year: "numeric" });

const MS_PER_DAY = 86_400_000;
const DAYS_PER_WEEK = 7;
const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / MS_PER_DAY);

/** Where the day shown sits from today: "Today", "Tomorrow", "In 3 days", "2 days ago". */
const fromToday = (date: string, today: string) => {
  const days = daysBetween(today, date);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
};

/** The same for a week, from the Mondays of both: "This week", "Next week", "In 3 weeks". */
const weekFromToday = (monday: string, todaysMonday: string) => {
  const weeks = daysBetween(todaysMonday, monday) / DAYS_PER_WEEK;
  if (weeks === 0) return "This week";
  if (weeks === 1) return "Next week";
  if (weeks === -1) return "Last week";
  return weeks > 0 ? `In ${weeks} weeks` : `${-weeks} weeks ago`;
};

const states = {
  AWAITING_PAYMENT: "Waiting for payment",
  AWAITING_CHECK: "Waiting for receipt check",
  CONFIRMED: "Confirmed",
  BLOCKED: "Blocked",
};

export default {
  title: "Calendar",
  loading: "Loading the calendar",
  noVenues: "No venues yet.",
  noResources: "No resources at this venue yet.",
  venueLabel: "Venue",
  resourceLabel: "Resource",
  viewLabel: "View",
  day: "Day",
  week: "Week",
  today: "Today",
  previous: { day: "Previous day", week: "Previous week" },
  next: { day: "Next day", week: "Next week" },
  /** "Fri, 25 Dec 2026", or "21 Dec – 27 Dec 2026" for a week. */
  heading: (first: string, last: string) =>
    first === last ? fullDate(first) : `${dayAndMonth(first)} – ${dayMonthAndYear(last)}`,
  dayColumn: shortDate,
  timeZone: (timeZone: string) => `Venue time (${timeZone})`,
  closed: "Closed",
  byState: "Bookings by state",
  allBookings: "Bookings",
  /** "62% booked": how much of the open time shown is taken. */
  booked: (percent: number) => `${percent}% booked`,
  pickDate: "Pick a date",
  weekStrip: "Days of this week",
  weekday: weekdayShort,
  /** "M", for the week strip on a phone, where "Mon" doesn't fit. */
  weekdayLetter: onDate({ weekday: "narrow" }),
  dayNumber,
  /** "Dec, 3 bookings": read after a strip day's weekday and number, as "Mon 21 Dec, 3 bookings". */
  stripDayRest: (date: string, bookings: number, isClosed: boolean) =>
    `${monthShort(date)}, ${isClosed ? "closed" : bookings === 1 ? "1 booking" : `${bookings} bookings`}`,
  keys: { previous: "←", next: "→", today: "T", day: "D", week: "W", newBooking: "N" },
  fromToday,
  weekFromToday,
  newBooking: "New booking",
  clock,
  /** "45%" of a column's open time taken. */
  percent: (percent: number) => `${percent}%`,
  /** Under a column's name on another day than today. */
  bookingCount: (count: number, isAhead: boolean) => {
    if (count === 0) return isAhead ? "Nothing booked yet" : "No bookings";
    return count === 1 ? "1 booking" : `${count} bookings`;
  },
  onNow: "On now",
  onNowUntil: (time: string) => `On now · until ${time}`,
  blockedUntil: (time: string) => `Blocked until ${time}`,
  freeUntil: (time: string) => `Free until ${time}`,
  freeRestOfDay: "Free for the rest of the day",
  doneForToday: "Done for today",
  opensAgain: (time: string) => `Closed · opens ${time}`,
  balanceOwed: "Balance owed",
  /** "18:30–19:30": the slot a press on a free time would book. */
  slotRange: (from: string, to: string) => `${from}–${to}`,
  price: "Price",
  paid: "Paid",
  balance: "Balance",
  /** The current time on the venue's clock, beside the red line. */
  now: "Now",
  states,
  /** D-112: a booking across midnight shows on both days, each saying where the rest is. */
  continuesTo: (startsAt: string, endsAt: string, timeZone: string) =>
    `${clock(startsAt, timeZone)}, continues to ${clock(endsAt, timeZone)}`,
  fromBefore: (startsAt: string, endsAt: string, timeZone: string) =>
    `From ${new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short" }).format(new Date(startsAt))} ${clock(startsAt, timeZone)} to ${clock(endsAt, timeZone)}`,
  /** "19:00–20:00" on the venue's clock. */
  window: (startsAt: string, endsAt: string, timeZone: string) =>
    `${clock(startsAt, timeZone)}–${clock(endsAt, timeZone)}`,
  /** "Free: Court 1, Fri 25 Dec, 19:00", where the column is "Fri 25 Dec". */
  freeSlot: (where: string, time: string) => `Free: ${where}, ${time}`,
};
