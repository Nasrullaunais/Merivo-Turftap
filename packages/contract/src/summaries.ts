import { z } from "zod";

import { BOOKING_STATUSES } from "./bookings";
import { CHANNELS } from "./channels";
import { Id, LocalDate, Money } from "./common";
import { PAYMENT_KINDS } from "./payments";

/** A period is at most this many months (SUM-*). */
export const MAX_SUMMARY_MONTHS = 13;
/** SUM-03: a membership is "ending soon" when it ends within this many days. */
export const ENDING_SOON_DAYS = 7;

export const SUMMARY_GROUPINGS = [
  "day",
  "week",
  "month",
  "venue",
  "kind",
  "status",
  "resource",
  "plan",
  "staff",
  "channel",
] as const;
export type SummaryGrouping = (typeof SUMMARY_GROUPINGS)[number];
export const SUMMARY_TIME_GROUPINGS = ["day", "week", "month"] as const satisfies SummaryGrouping[];

/** Each measure and the groupings it allows besides time and venue. */
export const SUMMARY_MEASURES = {
  moneyTaken: ["kind"],
  bookings: ["status", "resource", "channel"],
  fill: ["resource"],
  memberships: ["plan", "channel"],
  receiptChecks: ["staff"],
} as const satisfies Record<string, readonly SummaryGrouping[]>;

export type SummaryMeasure = keyof typeof SUMMARY_MEASURES;
const MEASURE_NAMES = Object.keys(SUMMARY_MEASURES) as [SummaryMeasure, ...SummaryMeasure[]];

/** "a,b" in the query string becomes ["a", "b"]. */
const commaList = <T extends z.ZodType<unknown, string[]>>(list: T) =>
  z
    .string()
    .transform((text) => text.split(",").filter(Boolean))
    .pipe(list);

/**
 * `from` and `to` are dates on each venue's own clock, both included. A grouping a measure doesn't
 * allow is refused, so ask for differently grouped measures in separate requests.
 */
export const SummaryFilters = z.object({
  measures: commaList(z.array(z.enum(MEASURE_NAMES)).min(1)),
  groupBy: commaList(z.array(z.enum(SUMMARY_GROUPINGS))).optional(),
  from: LocalDate,
  to: LocalDate,
  venueId: z.coerce.number().pipe(Id).optional(),
});

/** Set only when grouped that way. `period` is the first day of its day, week (Monday) or month. */
const groupKeys = {
  period: LocalDate.optional(),
  venueId: Id.optional(),
};

const MoneyTaken = z
  .object({
    measure: z.literal("moneyTaken"),
    ...groupKeys,
    kind: z.enum(PAYMENT_KINDS).optional(),
    /** Accepted payments added up, refunds negative. One row per currency. */
    amount: Money,
  })
  .meta({ id: "MoneyTakenSummary" });

const Bookings = z
  .object({
    measure: z.literal("bookings"),
    ...groupKeys,
    status: z.enum(BOOKING_STATUSES).optional(),
    resourceId: Id.optional(),
    channel: z.enum(CHANNELS).optional(),
    /** Bookings whose start falls in the group (D-77). */
    count: z.number().int(),
  })
  .meta({ id: "BookingsSummary" });

const Fill = z
  .object({
    measure: z.literal("fill"),
    ...groupKeys,
    resourceId: Id.optional(),
    /** Minutes of opening hours, less Closed Dates and Blocked Times. */
    sellableMinutes: z.number().int(),
    /** Of those, minutes held by bookings. How full = held ÷ sellable. */
    heldMinutes: z.number().int(),
  })
  .meta({ id: "FillSummary" });

const Memberships = z
  .object({
    measure: z.literal("memberships"),
    ...groupKeys,
    planId: Id.optional(),
    channel: z.enum(CHANNELS).optional(),
    /** Active on the group's last day, or today if the group is still running (D-78). */
    active: z.number().int(),
    /** Of the active ones, those ending within `ENDING_SOON_DAYS` days of that day. */
    endingSoon: z.number().int(),
    /** Starting in the group, unless unpaid in time or cancelled. */
    started: z.number().int(),
    /** Of those started, the ones bought before the same customer's membership of that plan ended. */
    renewed: z.number().int(),
  })
  .meta({ id: "MembershipsSummary" });

const ReceiptChecks = z
  .object({
    measure: z.literal("receiptChecks"),
    ...groupKeys,
    /** The staff member who checked; set only when grouped by `staff`. */
    userId: Id.optional(),
    /** Receipts accepted or rejected in the group. */
    checked: z.number().int(),
    rejected: z.number().int(),
    /** Average minutes from receipt sent to its Receipt Check; null when none were checked. */
    averageWaitMinutes: z.number().int().nullable(),
    /** Waiting for a Receipt Check at the group's end (D-78); null when grouped by `staff`. */
    waiting: z.number().int().nullable(),
  })
  .meta({ id: "ReceiptChecksSummary" });

/** One row per measure and group. Groups with nothing to count are left out. */
export const Summary = z
  .discriminatedUnion("measure", [MoneyTaken, Bookings, Fill, Memberships, ReceiptChecks])
  .meta({ id: "Summary" });

export const SUMMARY_SORT_FIELDS = ["period"] as const;

export type Summary = z.output<typeof Summary>;
export type SummaryFilters = z.output<typeof SummaryFilters>;
