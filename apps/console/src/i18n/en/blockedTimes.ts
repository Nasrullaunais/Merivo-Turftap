import dates from "./dates";

const day = (timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const clock = (timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

const isoDate = (timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone });
const shortDay = (timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short", day: "numeric", month: "short" });
const MIDNIGHT = "24:00";
const MS_PER_DAY = 86_400_000;
/** A window that ends at the midnight closing the day it started on reads "–24:00". */
const endsAtMidnight = (start: Date, end: Date, timeZone: string) =>
  clock(timeZone).format(end) === "00:00" &&
  end.getTime() - start.getTime() <= MS_PER_DAY &&
  isoDate(timeZone).format(start) !== isoDate(timeZone).format(end);
/** "2026-12-25" as "Fri 25 Dec". */
const shortDate = (date: string) => shortDay("UTC").format(new Date(`${date}T00:00:00Z`));

export default {
  title: "Blocked Times",
  loading: "Loading Blocked Times",
  none: "Nothing blocked.",
  /** The venue's date the block starts on, such as "2026-12-25". */
  startDate: (startsAt: string, timeZone: string) => isoDate(timeZone).format(new Date(startsAt)),
  /** "10:00–12:00", or "10:00 – Sat 26 Dec, 08:00" when it ends on a later day. */
  hours: (startsAt: string, endsAt: string, timeZone: string) => {
    const [start, end] = [new Date(startsAt), new Date(endsAt)];
    const from = clock(timeZone).format(start);
    const to = endsAtMidnight(start, end, timeZone) ? MIDNIGHT : clock(timeZone).format(end);
    const sameDay =
      isoDate(timeZone).format(start) === isoDate(timeZone).format(end) ||
      endsAtMidnight(start, end, timeZone);
    return sameDay ? `${from}–${to}` : `${from} – ${shortDay(timeZone).format(end)}, ${to}`;
  },
  /** "Fri, 25 Dec 2026 · 10:00–12:00", or both days when it runs past midnight. */
  window: (startsAt: string, endsAt: string, timeZone: string) => {
    const [start, end] = [new Date(startsAt), new Date(endsAt)];
    const [startDay, endDay] = [day(timeZone).format(start), day(timeZone).format(end)];
    const from = clock(timeZone).format(start);
    if (endsAtMidnight(start, end, timeZone)) return `${startDay} · ${from}–${MIDNIGHT}`;
    const to = clock(timeZone).format(end);
    return startDay === endDay
      ? `${startDay} · ${from}–${to}`
      : `${startDay} ${from} – ${endDay} ${to}`;
  },
  shortDate,
  length: dates.length,
  days: (count: number) => `${count} days`,
  now: "Blocked now",
  unblock: "Unblock",
  unblockFor: (window: string) => `Unblock ${window}`,
  addTitle: "Block this resource",
  timeline: {
    label: "The next two weeks",
    /** What a day's column says to screen readers. */
    day: (date: string, count: number) =>
      count === 0
        ? `${shortDate(date)}, nothing blocked`
        : `${shortDate(date)}, ${count === 1 ? "1 Blocked Time" : `${count} Blocked Times`}`,
    block: (date: string) => `Block ${shortDate(date)}`,
    closed: (date: string) => `${shortDate(date)}, closed`,
    today: "Today",
    /** The legend under the two weeks: what the column's colours mean. */
    open: (from: string, to: string) => `Open ${from}–${to}`,
    blocked: "Blocked",
    shut: "Closed",
  },
  flow: {
    answers: "Blocked Time so far",
    change: "Change",
    steps: { day: "Which day?", time: "When?", reason: "Why?" },
    daysLabel: "The next two weeks",
    today: "Today",
    closed: "Closed",
    hasBlock: "Already has a Blocked Time",
    anotherDate: "Another date",
    howLong: "How long",
    lengths: { hours: "Some hours", day: "Whole day", days: "Several days" },
    presetsLabel: "Usual times",
    presets: { morning: "Morning", afternoon: "Afternoon", evening: "Evening" },
    hoursLabel: "Hours blocked",
    startLabel: "From",
    endLabel: "To",
    lastDayLabel: "Until which day?",
    /** "Fri 25 Dec → Sun 27 Dec". */
    dayRange: (from: string, to: string) => `${shortDate(from)} → ${shortDate(to)}`,
    clashTitle: (count: number) =>
      count === 1 ? "A booking holds this time" : `${count} bookings hold this time`,
    blockClash: (count: number) =>
      count === 1 ? "Overlaps a Blocked Time" : `Overlaps ${count} Blocked Times`,
    past: "That time has already passed",
    reasonsLabel: "Common reasons",
    reasons: ["Maintenance", "Private event", "Coaching", "Tournament", "Cleaning"],
    otherReason: "Other",
    reasonLabel: "Reason staff see (optional)",
    submit: "Block",
  },
};
