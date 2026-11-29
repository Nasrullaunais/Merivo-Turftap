const clock = (instant: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(instant));
const shortDate = (instant: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(instant));
const onDate = (options: Intl.DateTimeFormatOptions) => (date: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(
    new Date(`${date}T00:00:00Z`),
  );
const dayOf = onDate({ weekday: "short", day: "numeric", month: "short" });
const weekday = onDate({ weekday: "short" });

const MINUTES_PER_HOUR = 60;
const HALF_HOUR = 30;
/** "45 min", "1 hour", "1½ hours", "2 hours". */
const length = (minutes: number) => {
  if (minutes < MINUTES_PER_HOUR) return `${minutes} min`;
  if (minutes === MINUTES_PER_HOUR) return "1 hour";
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  if (rest === 0) return `${hours} hours`;
  return rest === HALF_HOUR ? `${hours}½ hours` : `${hours} h ${rest} min`;
};

export default {
  title: "Walk-in booking",
  loading: "Loading the slot",
  /** "Fri 25 Dec, 19:00–21:00" on the venue's clock. */
  when: (startsAt: string, endsAt: string, timeZone: string) =>
    `${shortDate(startsAt, timeZone)}, ${clock(startsAt, timeZone)}–${clock(endsAt, timeZone)}`,
  whoLabel: "Phone or name",
  whoPlaceholder: "Name or number",
  whoHint: "Type a phone number or part of a name.",
  recent: "Recent customers",
  matches: "Customers found",
  searching: "Looking…",
  noMatch: "No one by that name yet.",
  noMatchNumber: "No one with that number yet.",
  /** "Add “Kamal” as a new customer" */
  addNamed: (name: string) => `Add “${name}” as a new customer`,
  addNumber: "Add a new customer with this number",
  newCustomerButton: "New customer",
  /** The same button on a phone, where the search box needs the room. */
  newShort: "New",
  searchInstead: "Search",
  phoneLabel: "Phone number",
  phonePlaceholder: "077 123 4567",
  phoneUnfinished: "Type the whole number, like 077 123 4567",
  alreadyCustomer: "Already a customer",
  /** "New customer: 077 123 4567" */
  newCustomer: (phone: string) => `New customer: ${phone}`,
  someoneElse: "Someone else",
  nameLabel: "Name",
  lengthLabel: "How long",
  paymentLabel: "Payment",
  payments: { CASH: "Paid in cash", PAY_LATER: "Pay later" },
  price: "Price",
  balance: "Balance",
  notBookable: "This time can't be booked. Pick a free slot.",
  submit: "Book",
  repeatLabel: "Repeat every week",
  weeksLabel: "Weeks",
  /** "Fri 25 Dec – Fri 12 Feb", the first and last week of a Repeat Series. */
  weekRange: (first: string, last: string) => `${dayOf(first)} – ${dayOf(last)}`,
  bookWeeks: (weeks: number) => `Book ${weeks} weeks`,
  clashTitle: (count: number) => (count === 1 ? "1 week isn't free" : `${count} weeks aren't free`),
  clashList: "Weeks that aren't free",
  fullDate: onDate({ weekday: "long", day: "numeric", month: "long", year: "numeric" }),
  /** "3 of 4 weeks are free" */
  freeOf: (free: number, weeks: number) => `${free} of ${weeks} weeks are free`,
  skipAndBook: (free: number) =>
    free === 1 ? "Skip and book 1 week" : `Skip and book ${free} weeks`,
  cancelClash: "Cancel",

  // TOD-02: the quick walk-in from Today, one question at a time.
  answers: "Booking so far",
  /** Hidden from sight: the answer beside it says what changes. */
  change: "Change",
  steps: {
    type: "Type",
    length: "How long",
    day: "Which day",
    time: "When",
    who: "Who",
    pay: "Payment",
  },
  length,
  clock,
  loadingResources: "Loading resources",
  loadingTimes: "Loading free times",
  laterTimes: "Later times",
  /** `when` is the day asked about, left out for today. */
  nothingFree: (minutes: number, when?: string) =>
    `Nothing free ${when ? `on ${dayOf(when)}` : "today"} for ${length(minutes)}`,
  shorter: "Shorter",
  otherDay: "Another day",
  /** "Today", else the weekday: the small word over a day's number. */
  dayWord: (date: string, today: string) => (date === today ? "Today" : weekday(date)),
  /** "Wed 2 Dec", or "Today, Mon 30 Nov". */
  dayChoice: (date: string, today: string) =>
    date === today ? `Today, ${dayOf(date)}` : dayOf(date),
  dayLabel: dayOf,
  dayNumber: onDate({ day: "numeric" }),
  next: "Next",
};
