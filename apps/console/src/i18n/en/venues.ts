const END_OF_DAY = "24:00";
const SHORT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_NAME = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export default {
  title: "Venues",
  loading: "Loading venues",
  loadingOne: "Loading the venue",
  backToVenues: "Back to venues",
  none: "No venues yet.",
  addTitle: "Add a venue",
  nameLabel: "Name",
  addressLabel: "Address",
  phoneLabel: "Phone number",
  phoneInvalid: "Enter a phone number like 011 234 5678",
  hoursLabel: "Opening hours",
  copyHours: "Copy the hours of another venue",
  likeVenue: (name: string) => `Like ${name}`,
  closedDay: "Closed",
  grid: {
    label: "Opening hours, Monday to Sunday, from 04:00 to 04:00 the next morning",
    hint: "Tap or drag to paint when it's open. Start on open hours to close them.",
    keys: "Arrow keys move between half hours; Space opens or closes one.",
    midnight: "00",
    afterMidnight: "After midnight",
    opening: (days: string, span: string) => `Open ${days}, ${span}`,
    closing: (days: string, span: string) => `Close ${days}, ${span}`,
    at: (day: string, time: string, open: boolean) =>
      `${day} ${time} · ${open ? "open" : "closed"}`,
    heard: (days: string, span: string, open: boolean) =>
      `${days} ${span} ${open ? "open" : "closed"}`,
    copyToEveryDay: (day: string) => `Copy ${day} to every day`,
    copied: (day: string) => `Every day now has ${day}'s hours`,
  },
  submit: "Add venue",
  flow: {
    answers: "Venue so far",
    change: "Change",
    steps: { name: "What is it called?", where: "Where is it?", hours: "When is it open?" },
    nameTaken: "Another venue already has this name",
    nameMissing: "Give the venue a name",
    addressMissing: "Add the address",
    sameAs: "Same as another venue",
  },
  first: {
    title: "Set up your first venue",
    pathLabel: "From a venue to bookings",
    path: { venue: "Venue", resources: "Resources", payment: "Payments", bookings: "Bookings" },
  },
  hero: {
    loading: "Loading the venues' summary",
    venuesWord: (count: number) => (count === 1 ? "venue" : "venues"),
    openNow: (count: number, of: number) => `${count} of ${of} open now`,
    toFinish: (count: number) => plural(count, "venue to finish", "venues to finish"),
    allReady: "All ready for bookings",
  },
  ready: {
    ready: "Ready for bookings",
    readyGym: "Ready for memberships",
    toGo: (count: number) => (count === 1 ? "1 step to go" : `${count} steps to go`),
    stepsLeft: (count: number) =>
      count === 1 ? "1 step before bookings" : `${count} steps before bookings`,
    turnedOff: "Turned off",
  },
  next: {
    resources: "Add a resource",
    hours: "Set opening hours",
    payment: "Set how customers pay",
  },
  facts: {
    label: "At a glance",
    resources: "Resources",
    hours: "Opening hours",
    payment: "Payments",
    photos: "Photos",
    closedDates: "Closed Dates",
    gym: "Gym",
    notSet: "Not set",
    noneYet: "None yet",
    setUp: "Set up",
    photosCount: (count: number) => plural(count, "photo", "photos"),
    bankAdvance: (percent: number) => `${percent}% Advance`,
    bankFull: "Full amount",
    atVenue: "At the venue",
    noneComing: "None coming",
    hasGym: "Has a gym",
    noGym: "No gym",
  },
  edit: {
    title: "Edit the venue",
    label: "Edit",
    hours: "Change the opening hours",
    save: "Save",
    cancel: "Cancel",
    unsaved: "Not saved yet",
  },
  openCalendar: "Open the calendar",
  openCheckIns: "Open check-ins",
  calendar: "Calendar",
  call: (phone: string) => `Call ${phone}`,
  gym: {
    title: "Gym",
    hasGymLabel: "This venue has a gym",
    hasGym: "Sells Membership Plans and checks members in.",
    noGym: "No gym here, so no Membership Plans or check-ins.",
    repeatLabel: "Allow more than one check-in a day",
    repeats: "A membership can be checked in more than once a day.",
    onceADay: "A membership can be checked in once a day.",
    saved: "Saved",
  },
  shortDays: SHORT_DAYS,
  letters: ["M", "T", "W", "T", "F", "S", "S"],
  open: {
    /** "Open · until 22:00"; a day that runs to the end reads "until midnight". */
    openUntil: (closes: string) => `Open · until ${closes === END_OF_DAY ? "midnight" : closes}`,
    closesAt: (closes: string) => `Closes at ${closes === END_OF_DAY ? "midnight" : closes}`,
    closed: "Closed",
    closedDate: (reason: string | null) => (reason ? `Closed today · ${reason}` : "Closed today"),
    opensToday: (opens: string) => `Opens at ${opens}`,
    opensTomorrow: (opens: string) => `Opens tomorrow ${opens}`,
    /** "Opens Mon 06:00" */
    opensOn: (date: string, opens: string) =>
      `Opens ${DAY_NAME.format(new Date(`${date}T00:00:00Z`))} ${opens}`,
    noHours: "No opening hours",
  },
  /** "Mon–Fri" or "Sat" or "Every day". */
  dayRange: (from: number, to: number) =>
    from === 1 && to === 7
      ? "Every day"
      : from === to
        ? SHORT_DAYS[from - 1]!
        : `${SHORT_DAYS[from - 1]}–${SHORT_DAYS[to - 1]}`,
  hoursSpan: (opens: string, closes: string) => `${opens}–${closes}`,
  /** "08:00–12:00, 15:00–23:00": one day's Open Stretches. */
  stretches: (times: string[][]) => times.map(([opens, closes]) => `${opens}–${closes}`).join(", "),
  hoursLength: (minutes: number) =>
    minutes % 60 === 0 ? `${minutes / 60} h` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`,
  weekLabel: "Opening hours this week",
  weekDay: (day: string, hours: string | null, isToday: boolean) =>
    `${day}${isToday ? " (today)" : ""}: ${hours ?? "closed"}`,
  weekdays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
};
