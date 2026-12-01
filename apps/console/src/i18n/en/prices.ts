import dates from "./dates";

const rupees = new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 });

export default {
  priceInvalid: "Enter whole rupees above 0, such as 4500",
  defaultPriceTitle: "Default price",
  defaultPriceLabel: "Default price per slot (LKR)",
  saveDefaultPrice: "Save price",
  cancel: "Cancel",
  lower: "Lower the default price",
  higher: "Raise the default price",
  lowerHint: "Lower",
  higherHint: "Raise",
  saved: "Saved",
  notSaved: "Not saved yet",
  /** Under the default price: what one slot is, such as "per 60 min slot". */
  perSlotOf: (minutes: number) => `per ${minutes} min slot`,
  title: "Prices",
  rulesTitle: "Price Rules",
  rulesLoading: "Loading Price Rules",
  noRules: "No Price Rules yet.",
  rule: (days: string, from: string, to: string) => `${days} ${from}–${to}`,
  hours: (from: string, to: string) => `${from}–${to}`,
  length: dates.length,
  deleteRule: "Delete",
  deleteRuleFor: (rule: string) => `Delete the Price Rule for ${rule}`,
  deleteTitle: (rule: string) => `Delete the Price Rule for ${rule}?`,
  /** What goes with it: those hours fall back to the default price for new bookings. */
  deleteHint: (price: string) =>
    `New bookings at these times will cost the default price instead of ${price}.`,
  keep: "Keep it",
  addRuleTitle: "Add a Price Rule",
  weekdaysLabel: "Days",
  weekdaysMissing: "Choose at least one day",
  rulePriceLabel: "Price per slot (LKR)",
  addRule: "Add Price Rule",
  weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  weekdayNames: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  everyDay: "Every day",
  /** The week map (VEN-05): days down the side, hours along the top. */
  map: {
    label: "Prices across the week",
    loading: "Loading prices",
    closed: "Closed",
    default: "Default",
    today: "Today",
    /** On a default stretch under the pointer: pressing it starts a Price Rule there. */
    priceIt: "Set a price",
    /** The legend: each price shown, cheapest first. */
    legend: "What each colour costs",
    /** "Monday: 06:00–18:00 LKR 4,500, 18:00–24:00 LKR 6,000" for screen readers. */
    day: (name: string, parts: string[]) => `${name}: ${parts.join(", ")}`,
    part: (from: string, to: string, price: string | null) =>
      price ? `${from}–${to} ${price}` : `${from}–${to} closed`,
    /** A price in a narrow bar: "6,000" (the legend says LKR). */
    short: (amountInCents: number) => rupees.format(amountInCents / 100),
  },
  /** Beside a price: how far it is from the default, "+1,500" or "−500". */
  difference: (cents: number) => `${cents > 0 ? "+" : "−"}${rupees.format(Math.abs(cents) / 100)}`,
  differenceFor: (cents: number) =>
    `${rupees.format(Math.abs(cents) / 100)} ${cents > 0 ? "more" : "less"} than the default`,
  flow: {
    answers: "Price Rule so far",
    change: "Change",
    next: "Next",
    steps: { days: "Which days?", times: "What hours?", price: "How much per slot?" },
    dayPresetsLabel: "Usual days",
    weekdays: "Weekdays",
    weekend: "Weekend",
    everyDay: "Every day",
    timePresetsLabel: "Usual hours",
    timePresets: {
      morning: "Morning",
      daytime: "Daytime",
      evening: "Evening",
      allDay: "All day",
      free: "Free hours",
    },
    /** Beside a usual window that already has a Price Rule on these days. */
    taken: "already has a Price Rule",
    /** "Price Rules already cover every hour on Sat, Sun": nothing is left to price. */
    full: (days: string) => `Price Rules already cover every hour on ${days}`,
    hoursLabel: "Hours",
    startLabel: "From",
    endLabel: "To",
    /** "Overlaps Sat, Sun 08:00–24:00": the API refuses two rules over the same time. */
    clash: (rule: string) => `Overlaps ${rule}`,
    priceChoices: "Price per slot",
    otherPrice: "Other",
  },
};
