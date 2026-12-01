const onDate = (options: Intl.DateTimeFormatOptions) => (date: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(
    new Date(`${date}T00:00:00Z`),
  );
const weekdayDayMonth = onDate({ weekday: "short", day: "numeric", month: "short" });
const longDate = onDate({ weekday: "long", day: "numeric", month: "long" });
const clock = (instant: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(instant));

export default {
  title: "Gym",
  loading: "Loading the gym",
  longDate,
  /** The hero's headline: the count, then these words. */
  inToday: "in today",
  noneIn: "No one in yet",
  whoIsIn: "Checked in today",
  /** "Saman Perera at 08:30", read out for each face in the hero. */
  inAt: (name: string, instant: string, timeZone: string) =>
    `${name} at ${clock(instant, timeZone)}`,
  /** The faces beyond the ones shown. */
  more: (count: number) => `+${count}`,
  venueLabel: "Venue",
  allGyms: "All gyms",
  checkIn: "Check in",
  sell: "Sell a membership",
  needsYou: "Needs you",
  /** The hero's counts; each one shows those memberships below. */
  need: {
    endingSoon: (count: number) => `${count} ending this week`,
    owing: (count: number) => (count === 1 ? "1 owes a Balance" : `${count} owe a Balance`),
    toCheck: (count: number) => (count === 1 ? "1 receipt to check" : `${count} receipts to check`),
  },
  allClear: "All clear",
  noGyms: "No venue has a gym yet.",
  openVenues: "Venues",

  memberships: "Memberships",
  shows: "Show memberships",
  show: {
    all: "All",
    active: "Active",
    endingSoon: "Ending soon",
    owing: "Balance owed",
    toCheck: "Waiting for receipt check",
    unpaid: "Waiting for payment",
    finished: "Ended or cancelled",
  },

  // MEM-03: selling at the desk, one question at a time.
  answers: "Sale so far",
  change: "Change",
  steps: { plan: "Which plan", who: "Who", start: "Starts", pay: "Payment" },
  next: "Next",
  startsToday: "Starts today",
  /** "Starts Mon 15 Feb" */
  startsOn: (date: string) => `Starts ${weekdayDayMonth(date)}`,
  /** The small word over a day's number in the start picker. */
  dayWord: (date: string, today: string) =>
    date === today ? "Today" : onDate({ weekday: "short" })(date),
  dayNumber: onDate({ day: "numeric" }),
  dayChoice: (date: string) => weekdayDayMonth(date),
};
