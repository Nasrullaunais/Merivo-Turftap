import { z } from "zod";

import {
  Id,
  LocalTime,
  localTimeAt,
  minuteOfDay,
  PhoneInput,
  PhoneNumber,
  QueryBoolean,
  Timestamp,
} from "./common";

const MAX_NAME_LENGTH = 80;
const MAX_TEXT_LENGTH = 500;
const MIN_PAYMENT_TIME_LIMIT_MINUTES = 10;
const MAX_PAYMENT_TIME_LIMIT_MINUTES = 24 * 60;
const MAX_CANCELLATION_CUT_OFF_HOURS = 7 * 24;
const MIN_SERIES_PAYMENT_DAYS_BEFORE = 1;
const MAX_SERIES_PAYMENT_DAYS_BEFORE = 7;

export const FULL_AMOUNT_PERCENT = 100;
export const DEFAULT_PAYMENT_TIME_LIMIT_MINUTES = 20;
export const DEFAULT_CANCELLATION_CUT_OFF_HOURS = 6;
export const DEFAULT_SERIES_PAYMENT_DAYS_BEFORE = 2;

/** Monday is 1 and Sunday is 7 (ISO weekdays). */
export const Weekday = z.number().int().min(1).max(7);

const MINUTES_PER_DAY = 24 * 60;
const DAYS_IN_WEEK = 7;
const MAX_STRETCHES_PER_DAY = 6;
/** ADR 0014: a venue's day runs from 04:00 to 04:00 the next morning. */
export const DAY_STARTS_AT_MINUTE = 4 * 60;

/**
 * Minutes from midnight at the start of the venue's day that `time` belongs to: "18:00" is 1080,
 * "02:00" is after midnight, 1560. As an `end`, "04:00" is the end of the day, 1680.
 */
export function dayMinuteOf(time: string, edge: "start" | "end" = "start"): number {
  const minute = minuteOfDay(time);
  const afterMidnight =
    minute < DAY_STARTS_AT_MINUTE || (edge === "end" && minute === DAY_STARTS_AT_MINUTE);
  return afterMidnight ? minute + MINUTES_PER_DAY : minute;
}

/** The inverse of `dayMinuteOf`: 1560 is "02:00" and 1440 is "24:00". */
export const dayTimeAt = (minute: number) =>
  localTimeAt(minute > MINUTES_PER_DAY ? minute - MINUTES_PER_DAY : minute);

export const OpenStretch = z
  .object({ weekday: Weekday, opens: LocalTime, closes: LocalTime })
  .refine((stretch) => dayMinuteOf(stretch.opens) < dayMinuteOf(stretch.closes, "end"), {
    message: "Must close after it opens, by 04:00 the next morning",
    path: ["closes"],
  })
  .meta({
    id: "OpenStretch",
    description:
      "D-111: one time the venue is open. Times before 04:00 are after midnight, so 18:00 to 02:00 closes at 2 am the next day.",
  });

/** Minutes from a weekday's midnight; `end` runs past 1440 after midnight. */
export type MinuteSpan = { start: number; end: number };

/** The weekday's Open Stretches, earliest first. */
export const stretchesOf = (hours: OpenStretch[], weekday: number): MinuteSpan[] =>
  hours
    .filter((stretch) => stretch.weekday === weekday)
    .map((stretch) => ({
      start: dayMinuteOf(stretch.opens),
      end: dayMinuteOf(stretch.closes, "end"),
    }))
    .sort((a, b) => a.start - b.start);

const OpeningHours = z
  .array(OpenStretch)
  .max(DAYS_IN_WEEK * MAX_STRETCHES_PER_DAY)
  .superRefine((hours, ctx) => {
    for (let weekday = 1; weekday <= DAYS_IN_WEEK; weekday++) {
      const stretches = stretchesOf(hours, weekday);
      if (stretches.some((stretch, i) => i > 0 && stretches[i - 1]!.end > stretch.start))
        ctx.addIssue({ code: "custom", message: "Open stretches on one day may not overlap" });
    }
  });

const neighbourOf = (weekday: number, step: 1 | -1) =>
  ((weekday - 1 + step + DAYS_IN_WEEK) % DAYS_IN_WEEK) + 1;

/**
 * When the venue is open on a date with this weekday, in minutes from that date's midnight: the
 * night before's hours after midnight, then its own stretches. Touching ones are joined.
 */
export function openOn(hours: OpenStretch[], weekday: number): MinuteSpan[] {
  const shifted = (day: number, by: number) =>
    stretchesOf(hours, day).map((span) => ({ start: span.start + by, end: span.end + by }));
  const spans = [
    ...shifted(neighbourOf(weekday, -1), -MINUTES_PER_DAY),
    ...stretchesOf(hours, weekday),
    ...shifted(neighbourOf(weekday, 1), MINUTES_PER_DAY),
  ];
  const joined: MinuteSpan[] = [];
  for (const span of spans) {
    const last = joined.at(-1);
    if (last && last.end >= span.start) last.end = Math.max(last.end, span.end);
    else joined.push({ ...span });
  }
  return joined
    .filter((span) => span.end > 0 && span.start < MINUTES_PER_DAY)
    .map((span) => ({
      start: Math.max(span.start, 0),
      end: Math.min(span.end, 2 * MINUTES_PER_DAY),
    }));
}

/** Where customers send a bank transfer (VEN-03). */
export const BankAccount = z
  .object({
    bankName: z.string(),
    branch: z.string().nullable(),
    accountName: z.string(),
    accountNumber: z.string(),
  })
  .meta({ id: "BankAccount" });

export const BankAccountInput = z
  .object({
    bankName: z.string().trim().min(1).max(MAX_NAME_LENGTH),
    branch: z.string().trim().max(MAX_NAME_LENGTH).nullable().default(null),
    accountName: z.string().trim().min(1).max(MAX_NAME_LENGTH),
    accountNumber: z
      .string()
      .trim()
      .regex(/^\d[\d -]{3,29}$/, "Use digits, with spaces or dashes if you like"),
  })
  .meta({ id: "BankAccountInput" });

export const Venue = z
  .object({
    id: Id,
    name: z.string(),
    description: z.string().nullable(),
    address: z.string(),
    phone: PhoneNumber,
    timeZone: z.string(),
    openingHours: z.array(OpenStretch),
    bankAccount: BankAccount.nullable(),
    /** The Advance asked for when booking online; 100 means the full amount. */
    advancePercent: z.number().int(),
    paymentTimeLimitMinutes: z.number().int(),
    cancellationCutOffHours: z.number().int(),
    /** Customers pay everything at the venue; bank account and Advance are not used. */
    payAtVenue: z.boolean(),
    /** How many days before each Repeat Series booking its Advance is asked for. */
    seriesPaymentDaysBefore: z.number().int(),
    /** VEN-08: only a venue with a gym sells Membership Plans. */
    hasGym: z.boolean(),
    /** MEM-05: a membership may be checked in more than once a day. */
    repeatCheckIns: z.boolean(),
    active: z.boolean(),
    createdAt: Timestamp,
    updatedAt: Timestamp,
  })
  .meta({ id: "Venue" });

const venueFields = {
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH),
  description: z.string().trim().max(MAX_TEXT_LENGTH).nullable(),
  address: z.string().trim().min(1).max(MAX_TEXT_LENGTH),
  phone: PhoneInput,
  openingHours: OpeningHours,
  bankAccount: BankAccountInput.nullable(),
  advancePercent: z.number().int().min(1).max(FULL_AMOUNT_PERCENT),
  paymentTimeLimitMinutes: z
    .number()
    .int()
    .min(MIN_PAYMENT_TIME_LIMIT_MINUTES)
    .max(MAX_PAYMENT_TIME_LIMIT_MINUTES),
  cancellationCutOffHours: z.number().int().min(0).max(MAX_CANCELLATION_CUT_OFF_HOURS),
  payAtVenue: z.boolean(),
  seriesPaymentDaysBefore: z
    .number()
    .int()
    .min(MIN_SERIES_PAYMENT_DAYS_BEFORE)
    .max(MAX_SERIES_PAYMENT_DAYS_BEFORE),
  hasGym: z.boolean(),
  repeatCheckIns: z.boolean(),
};

export const CreateVenue = z
  .object({
    ...venueFields,
    description: venueFields.description.default(null),
    bankAccount: venueFields.bankAccount.default(null),
    advancePercent: venueFields.advancePercent.default(FULL_AMOUNT_PERCENT),
    paymentTimeLimitMinutes: venueFields.paymentTimeLimitMinutes.default(
      DEFAULT_PAYMENT_TIME_LIMIT_MINUTES,
    ),
    cancellationCutOffHours: venueFields.cancellationCutOffHours.default(
      DEFAULT_CANCELLATION_CUT_OFF_HOURS,
    ),
    payAtVenue: venueFields.payAtVenue.default(false),
    seriesPaymentDaysBefore: venueFields.seriesPaymentDaysBefore.default(
      DEFAULT_SERIES_PAYMENT_DAYS_BEFORE,
    ),
    hasGym: venueFields.hasGym.default(false),
    repeatCheckIns: venueFields.repeatCheckIns.default(true),
  })
  .meta({ id: "CreateVenue" });

// Built from the plain fields, so a field left out of a PATCH never picks up a create default.
export const UpdateVenue = z.object(venueFields).partial().meta({ id: "UpdateVenue" });

export const VenueFilters = z.object({
  active: QueryBoolean.optional(),
});

export const VENUE_SORT_FIELDS = ["name", "createdAt"] as const;

export type Venue = z.output<typeof Venue>;
export type CreateVenue = z.output<typeof CreateVenue>;
export type UpdateVenue = z.output<typeof UpdateVenue>;
export type VenueFilters = z.output<typeof VenueFilters>;
export type OpenStretch = z.output<typeof OpenStretch>;
export type BankAccount = z.output<typeof BankAccount>;
