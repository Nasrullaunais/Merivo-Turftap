const MINUTE_MS = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

/** "07:12" on the venue's clock. */
const clock = (instant: string | Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(instant));

/** A date the venue's clock shows, such as "2026-12-25", needs no time zone of its own. */
const onDate = (options: Intl.DateTimeFormatOptions) => (date: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(
    new Date(`${date}T00:00:00Z`),
  );
const weekday = onDate({ weekday: "short" });

const MORNING_FROM = 4 * MINUTES_PER_HOUR;
const AFTERNOON_FROM = 12 * MINUTES_PER_HOUR;
const EVENING_FROM = 17 * MINUTES_PER_HOUR;
/** "morning" from 04:00, "afternoon" from 12:00, "evening" from 17:00. */
export const partOfDay = (minute: number) =>
  minute >= MORNING_FROM && minute < AFTERNOON_FROM
    ? "morning"
    : minute >= AFTERNOON_FROM && minute < EVENING_FROM
      ? "afternoon"
      : "evening";

/** "4 min", "2 h", "3 days". */
const span = (minutes: number) => {
  if (minutes < MINUTES_PER_HOUR) return `${minutes} min`;
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  if (hours < HOURS_PER_DAY) return `${hours} h`;
  const days = Math.floor(hours / HOURS_PER_DAY);
  return days === 1 ? "1 day" : `${days} days`;
};
const minutesSince = (since: string, now: Date) =>
  Math.max(0, Math.floor((now.getTime() - Date.parse(since)) / MINUTE_MS));

export default {
  title: "Today",
  venueLabel: "Venue",
  /** "Good evening, Saman"; "Hello, Saman" until the venue's clock is known. */
  greeting: (minute: number | undefined, name: string) =>
    minute === undefined ? `Hello, ${name}` : `Good ${partOfDay(minute)}, ${name}`,
  longDate: onDate({ weekday: "long", day: "numeric", month: "long" }),
  venueTime: "Venue time",
  thingsNeedYou: (count: number) =>
    count === 1 ? "1 thing needs you" : `${count} things need you`,
  allVenues: "All venues",

  needsYou: "Needs you",
  loadingNeedsYou: "Loading what needs you",
  allClear: "All clear",
  receiptsToCheck: "Receipts to check",
  balancesToCollect: "Balances to collect today",
  membershipsOwed: "Memberships with money owed",
  more: (count: number) => `+ ${count} more`,
  waited: (since: string, now: Date) => `Waiting ${span(minutesSince(since, now))}`,

  shortcuts: "Shortcuts",
  walkIn: "Walk-in booking",
  checkIn: "Check in",
  sell: "Sell a membership",

  nowAndNext: "Now and next",
  loadingNowAndNext: "Loading who is playing",
  noResources: "No resources to show yet.",
  now: "Now",
  next: "Next",
  minutesLeft: (minutes: number) => `${span(Math.max(1, minutes))} left`,
  /** "in 40 min" when it is close, the time when it isn't. */
  startsIn: (minutes: number, at: string) =>
    minutes < MINUTES_PER_HOUR ? `in ${minutes} min` : at,
  freeUntil: (time: string) => `Free until ${time}`,
  freeAllDay: "Free for the rest of today",
  blockedUntil: (time: string) => `Blocked until ${time}`,
  opensAt: (time: string) => `Opens ${time}`,
  /** A closed venue that opens on another day: "Opens Tue 06:00". */
  opensOn: (date: string, time: string) => `Opens ${weekday(date)} ${time}`,
  closed: "Closed",
  /** A booking on the next open day: "Tue 07:00". */
  onDay: (date: string, time: string) => `${weekday(date)} ${time}`,
  /** D-112: a booking across midnight says where its other part is. */
  continuesTo: (time: string) => `Continues to ${time}`,
  fromBefore: (date: string, time: string) => `From ${weekday(date)} ${time}`,
  nothingNext: "Nothing else today",
  dayBooked: (count: number) =>
    count === 0
      ? "Nothing booked that day"
      : count === 1
        ? "1 booking that day"
        : `${count} bookings that day`,
  nothingBooked: "Nothing booked",
  balance: (amount: string) => `Balance ${amount}`,

  todaySoFar: "Today so far",
  bookings: "Bookings",
  checkIns: "Check-ins",
  full: "Full",
  loadingNumbers: "Loading today's numbers",

  thisWeek: "This week",
  moneyTaken: "Money taken",
  howFull: "How full",
  activeMemberships: "Active memberships",
  whereFrom: "Where bookings came from",
  share: (percent: number) => `${percent}% of this week's bookings`,
  loadingWeek: "Loading this week",
  /** "↑ 12%" is shown; this is what screen readers hear with it. */
  change: (direction: "up" | "down" | "same", percent: number) =>
    direction === "same"
      ? "The same as last week"
      : `${direction === "up" ? "Up" : "Down"} ${percent}% on the same days last week`,
  vsLastWeek: "vs last week",
  percent: (value: number) => `${value}%`,

  clock,
  /** The letter under a day's bar: "M". */
  dayLetter: onDate({ weekday: "narrow" }),
};
