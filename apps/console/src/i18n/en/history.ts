import type { HistoryAction, HistoryActorType, HistorySubjectType } from "@turftap/contract";

import channels from "./channels";

const clock = (instant: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(instant));
const longDay = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00Z`));
const shortDay = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(`${date}T00:00:00Z`));

const ACTIONS: Record<HistoryAction, string> = {
  "booking.created": "Booking made",
  "booking.receipt-sent": "Receipt sent",
  "booking.confirmed": "Booking confirmed",
  "booking.reopened": "Booking reopened",
  "booking.cancelled": "Booking cancelled",
  "booking.expired": "Booking expired",
  "booking.moved": "Booking moved",
  "repeat-series.created": "Repeat Series made",
  "repeat-series.cancelled": "Repeat Series cancelled",
  "payment.receipt-sent": "Receipt sent",
  "payment.receipt-read": "Receipt read by AI",
  "payment.cash-recorded": "Cash taken",
  "payment.refund-recorded": "Refund given",
  "payment.accepted": "Receipt accepted",
  "payment.rejected": "Receipt rejected",
  "membership.created": "Membership sold",
  "membership.receipt-sent": "Receipt sent",
  "membership.activated": "Membership started",
  "membership.reopened": "Membership reopened",
  "membership.cancelled": "Membership cancelled",
  "membership.expired": "Membership expired",
  "membership.ended": "Membership ended",
  "membership.ending-reminder-sent": "Ending reminder sent",
  "check-in.created": "Checked in",
  "check-in.undone": "Check-in undone",
  "customer.created": "Customer added",
  "customer.updated": "Customer changed",
  "venue.created": "Venue added",
  "venue.updated": "Venue changed",
  "venue.deleted": "Venue removed",
  "resource.created": "Resource added",
  "resource.updated": "Resource changed",
  "resource.deleted": "Resource removed",
  "price-rule.created": "Price Rule added",
  "price-rule.updated": "Price Rule changed",
  "price-rule.deleted": "Price Rule removed",
  "closed-date.created": "Closed Date added",
  "closed-date.updated": "Closed Date changed",
  "closed-date.deleted": "Closed Date removed",
  "blocked-time.created": "Time blocked",
  "blocked-time.updated": "Blocked Time changed",
  "blocked-time.deleted": "Time unblocked",
  "photo.created": "Photo added",
  "photo.moved": "Photo moved",
  "photo.deleted": "Photo removed",
  "membership-plan.created": "Membership Plan added",
  "membership-plan.updated": "Membership Plan changed",
  "membership-plan.deleted": "Membership Plan turned off",
  "staff.created": "Staff member added",
  "staff.updated": "Staff member changed",
  "staff.deleted": "Staff member removed",
  "tenant.created": "Business opened on TurfTap",
  "tenant.turned-off": "Business paused",
  "tenant.turned-on": "Business back on",
  "whatsapp-number.linked": "WhatsApp number linked",
  "whatsapp-number.unlinked": "WhatsApp number unlinked",
};

const SUBJECTS: Record<HistorySubjectType, string> = {
  booking: "Bookings",
  "repeat-series": "Repeat Series",
  payment: "Payments",
  membership: "Memberships",
  "check-in": "Check-ins",
  customer: "Customers",
  venue: "Venues",
  resource: "Resources",
  "price-rule": "Price Rules",
  "closed-date": "Closed Dates",
  "blocked-time": "Blocked Times",
  photo: "Photos",
  "membership-plan": "Membership Plans",
  staff: "Staff",
  tenant: "Business",
  "whatsapp-number": "WhatsApp numbers",
};

/** The fields shown under an entry, in this order. Ids and inner fields have no label and stay hidden. */
const FIELDS: Record<string, string> = {
  name: "Name",
  planName: "Plan",
  phone: "Phone",
  price: "Price",
  amount: "Amount",
  startsAt: "Starts",
  endsAt: "Ends",
  startsOn: "Starts",
  endsOn: "Ends",
  date: "Date",
  channel: "Made on",
  /** Entries from before Channels (SUM-05) stay as they were written. */
  source: "Booked",
  kind: "Kind",
  note: "Note",
  role: "Role",
  allVenues: "Every venue",
  description: "Description",
  address: "Address",
  type: "Type",
  active: "On",
  hasGym: "Has a gym",
  repeatCheckIns: "More than one check-in a day",
  openingHours: "Opening hours",
  slotMinutes: "Slot length (minutes)",
  startIntervalMinutes: "Start every (minutes)",
  longestOnlineMinutes: "Longest online booking (minutes)",
  paymentTimeLimitMinutes: "Time to pay (minutes)",
  cancellationCutOffHours: "Cancel up to (hours before)",
  advancePercent: "Advance (%)",
  payAtVenue: "Pay at the venue",
  bankAccount: "Bank account",
  lengthCount: "Length",
  lengthUnit: "Length in",
  weekdays: "Days",
  startTime: "From",
  endTime: "Until",
  weeks: "Weeks",
  firstDate: "First date",
  position: "Place in gallery",
};

/** Stored values that are codes, in words. Codes not listed show as they are. */
const VALUES: Record<string, string> = {
  ...channels,
  ONLINE: "Online",
  WALK_IN: "Walk-in",
  TRANSFER: "Bank transfer",
  CASH: "Cash",
  REFUND: "Refund",
  OWNER: "Owner",
  MANAGER: "Manager",
  FRONT_DESK: "Front Desk",
  DAYS: "Days",
  MONTHS: "Months",
  FUTSAL_COURT: "Futsal court",
  TABLE_TENNIS_TABLE: "Table tennis table",
  POOL_TABLE: "Pool table",
};

export default {
  title: "History",
  loading: "Loading History",
  none: "Nothing has happened yet.",
  noMatches: "No changes match.",
  actions: ACTIONS,
  subjects: SUBJECTS,
  fields: FIELDS,
  values: VALUES,
  actors: {
    staff: "A staff member",
    customer: "The customer",
    assistant: "Assistant",
    system: "TurfTap",
    platform_admin: "TurfTap support",
    provider: "Payment provider",
  } satisfies Record<HistoryActorType, string>,
  /** "by Ruwan", read after the action. */
  by: (who: string) => `by ${who}`,
  /** Read between a field's old and new value. */
  to: "to",
  hidden: "Changed, not shown",
  changed: "Changed",
  yes: "Yes",
  no: "No",
  empty: "—",
  /** "10:42" on the venue's clock. */
  time: clock,
  today: "Today",
  yesterday: "Yesterday",
  /** "Monday 30 November 2026", a day's heading as screen readers hear it. */
  day: longDay,
  /** "Mon", over the day's number on a day's small calendar page. */
  weekday: (date: string) =>
    new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short" }).format(
      new Date(`${date}T00:00:00Z`),
    ),
  /** "Mon 30 Nov": a day's heading, and a date that changed. */
  date: shortDay,
  /** "Mon 30 Nov, 10:42" on the venue's clock. */
  dateTime: (instant: string, timeZone: string) =>
    `${new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short", day: "numeric", month: "short" }).format(new Date(instant))}, ${clock(instant, timeZone)}`,
  filters: {
    label: "Narrow the list",
    person: "Person",
    everyone: "Everyone",
    kind: "Kind of change",
    everything: "Everything",
    action: "What happened",
    anyAction: "Anything",
    venue: "Venue",
    allVenues: "All venues",
    when: "When",
    periods: {
      today: "Today",
      week: "Last 7 days",
      month: "Last 30 days",
      all: "All time",
    },
    /** The same periods where space is short. */
    shortPeriods: {
      today: "Today",
      week: "7 days",
      month: "30 days",
      all: "All time",
    },
    /** Opens a calendar to pick one day, or a first and last day. */
    pickDays: "Pick days",
    /** Clears one filter, said with its name: "Clear Person". */
    clearOne: (filter: string) => `Clear ${filter}`,
    clear: "Clear",
    /** Unfolds the rest of a long list of people: "6 more". */
    more: (count: number) => `${count} more`,
    loadingPeople: "Loading people",
  },
  /** The number that leads the page: "126" over "changes". */
  changeWord: (count: number) => (count === 1 ? "change" : "changes"),
  /** "126 changes", for screen readers and the count line. */
  count: (count: number) => `${count} ${count === 1 ? "change" : "changes"}`,
  /** The days a period covers: "Wed 25 Nov – Tue 1 Dec", or one day. */
  between: (start: string, end: string) =>
    start === end ? shortDay(start) : `${shortDay(start)} – ${shortDay(end)}`,
  /** A day's count; "12 so far" while older changes of that day may still be loading. */
  dayCount: (count: number, isPartial: boolean) =>
    isPartial ? `${count} so far` : `${count} ${count === 1 ? "change" : "changes"}`,
  /** "Who made changes this day", read before the faces. */
  whoThatDay: (names: string[]) => `By ${names.join(", ")}`,
  /** People past the faces shown in a day's heading: "+2". */
  morePeople: (count: number) => `+${count}`,
  /** How far down the list has come: "30 of 126". */
  shown: (shown: number, total: number) => `${shown} of ${total}`,
  more: "Show older",
  /** The end of the list, when nothing older is left. */
  end: "Nothing older",
  updating: "Updating the list",
};
