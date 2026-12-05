const wholeUnits = new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 });

export default {
  title: "Resources",
  loading: "Loading resources",
  loadingOne: "Loading the resource",
  backToVenue: "Back to the venue",
  /** The resource page's header (VEN-05 to VEN-07). */
  hero: {
    siblings: "Resources at this venue",
    openCalendar: "Open the calendar",
    block: "Block this resource",
    facts: "At a glance",
    prices: "Prices",
    blockedTimes: "Blocked Times",
    photos: "Photos",
    noneYet: "None yet",
    nothingBlocked: "Nothing blocked",
    blockedNow: "Blocked now",
    /** "Next Fri 25 Dec" for the next Blocked Time. */
    nextBlock: (day: string) => `Next ${day}`,
    photosCount: (count: number) => (count === 1 ? "1 photo" : `${count} photos`),
    /** "LKR 4,500–6,000" when Price Rules change the price. */
    priceRange: (currency: string, lowCents: number, highCents: number) =>
      `${currency} ${wholeUnits.format(lowCents / 100)}–${wholeUnits.format(highCents / 100)}`,
  },
  none: "No resources yet.",
  count: (count: number) => (count === 1 ? "1 resource" : `${count} resources`),
  turnedOff: "Turned off",
  types: {
    FUTSAL_COURT: "Futsal court",
    TABLE_TENNIS_TABLE: "Table tennis table",
    POOL_TABLE: "Pool table",
  },
  /** "2 futsal courts", for a type's count. */
  typeCount: (type: "FUTSAL_COURT" | "TABLE_TENNIS_TABLE" | "POOL_TABLE", count: number) => {
    const one = {
      FUTSAL_COURT: "futsal court",
      TABLE_TENNIS_TABLE: "table tennis table",
      POOL_TABLE: "pool table",
    }[type];
    return `${count} ${count === 1 ? one : `${one}s`}`;
  },
  slotLength: (minutes: number) => `${minutes} min slots`,
  startsEvery: (minutes: number) => `Starts every ${minutes} min`,
  priceLabel: "Price per slot (LKR)",
  addTitle: "Add a resource",
  nameLabel: "Name",
  slotLabel: "Slot length",
  intervalLabel: "Bookings start every",
  intervalHint: "On the clock: every 30 minutes means 17:00, 17:30, 18:00 …",
  minutes: (minutes: number) => `${minutes} minutes`,
  /** D-104: the Longest online booking. */
  longest: {
    label: "Longest online booking",
    upTo: (length: string) => `Up to ${length}`,
    /** Under the track, at each whole hour. */
    mark: (hours: number) => `${hours} h`,
    hint: "Customers and the Assistant can book up to this. Staff can book any length.",
    /** The pill on the resource's page. */
    pill: (length: string) => `Online up to ${length}`,
    change: "Change the longest online booking",
    save: "Save",
    cancel: "Cancel",
    saved: "Saved",
  },
  submit: "Add resource",
  /** What a new resource of each type is called when nothing is there to follow. */
  baseNames: {
    FUTSAL_COURT: "Court",
    TABLE_TENNIS_TABLE: "Table",
    POOL_TABLE: "Pool Table",
  },
  flow: {
    answers: "Resource so far",
    change: "Change",
    steps: { type: "What is it?", details: "Check and add" },
    here: (count: number) => `${count} here`,
    copyLabel: "Copy the settings of another resource",
    like: (name: string) => `Like ${name}`,
  },
  turnOff: "Turn off",
  turnOffFor: (name: string) => `Turn off ${name}`,
  turnOffTitle: (name: string) => `Turn off ${name}?`,
  turnOffHint: "Customers can no longer book it. Its past bookings stay.",
  keep: "Keep it",
};
