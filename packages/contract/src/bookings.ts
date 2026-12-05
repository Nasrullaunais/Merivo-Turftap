import { z } from "zod";

import {
  CENTS_PER_RUPEE,
  Id,
  LocalDate,
  LocalTime,
  Money,
  PhoneInput,
  PhoneNumber,
  QueryBoolean,
  Timestamp,
} from "./common";
import { CHANNELS } from "./channels";
import { CustomerName } from "./customers";
import { RESOURCE_TYPES } from "./resources";
import { BankAccount, FULL_AMOUNT_PERCENT } from "./venues";

export const BOOKING_STATUSES = [
  "AWAITING_PAYMENT",
  "AWAITING_CHECK",
  "CONFIRMED",
  "EXPIRED",
  "CANCELLED",
] as const;
/** Bookings in these states hold their slots; nobody else can book the same time. */
export const HOLDING_STATUSES = ["AWAITING_PAYMENT", "AWAITING_CHECK", "CONFIRMED"] as const;
export const WALK_IN_PAYMENTS = ["CASH", "PAY_LATER"] as const;

/** D-06: customers can book up to this many days ahead of the venue's today. */
export const BOOKING_HORIZON_DAYS = 30;
/** A whole day of the shortest slots; opening hours limit a booking long before this. */
export const MAX_SLOTS_PER_BOOKING = 96;
export const MAX_CANCEL_REASON_LENGTH = 200;

/** BKG-02: cents to pay online: the Advance rounded up to whole rupees, or nothing at Pay at Venue. */
export function amountDueOnline(
  priceCents: number,
  venue: { advancePercent: number; payAtVenue: boolean },
): number {
  if (venue.payAtVenue) return 0;
  const centsTimesPercent = priceCents * venue.advancePercent;
  return Math.ceil(centsTimesPercent / (FULL_AMOUNT_PERCENT * CENTS_PER_RUPEE)) * CENTS_PER_RUPEE;
}

export const Booking = z
  .object({
    id: Id,
    venueId: Id,
    resourceId: Id,
    customerId: Id,
    customerName: z.string(),
    customerPhone: PhoneNumber,
    /** BKG-09: the Repeat Series this booking belongs to, if any. */
    repeatSeriesId: Id.nullable(),
    startsAt: Timestamp,
    endsAt: Timestamp,
    status: z.enum(BOOKING_STATUSES),
    /** SUM-05: set by TurfTap from who booked. A Walk-in Booking is one made on the console. */
    channel: z.enum(CHANNELS),
    price: Money,
    /** What to pay online now: the full price or the Advance. Zero at a Pay at Venue venue. */
    amountDue: Money,
    /** The accepted payments added up, less refunds. */
    paid: Money,
    /**
     * What is still to pay: the price less what was paid. Zero once cancelled or expired. Below
     * zero after a move to a cheaper time (BKG-11): what was paid too much.
     */
    balance: Money,
    /** When the booking expires if no Transfer Receipt arrives. Missing when nothing is due online. */
    expiresAt: Timestamp.nullable(),
    cancellationCutOffHours: z.number().int(),
    /** Why it was cancelled. Staff always give one (BKG-07); customers may. */
    cancelReason: z.string().nullable(),
    /** PAY-01: where to send the money, while the booking waits for payment. */
    bankAccount: BankAccount.nullable(),
    createdAt: Timestamp,
    updatedAt: Timestamp,
  })
  .meta({ id: "Booking" });

/** BKG-04: who staff book for, and whether they paid the full price in cash at the desk. */
export const WalkIn = z
  .object({
    customerName: CustomerName,
    customerPhone: PhoneInput,
    payment: z.enum(WALK_IN_PAYMENTS),
  })
  .meta({ id: "WalkIn" });

/**
 * BKG-02: one or more back-to-back slots from `startsAt`. The server works out the rest.
 * Staff always send `walkIn` (BKG-04); customers and the Assistant never do.
 */
export const CreateBooking = z
  .object({
    resourceId: Id,
    startsAt: Timestamp,
    slots: z.number().int().min(1).max(MAX_SLOTS_PER_BOOKING).default(1),
    /** The price the customer was shown. If the price is now different, nothing is booked. */
    price: Money.optional(),
    walkIn: WalkIn.optional(),
  })
  .meta({ id: "CreateBooking" });

/**
 * BKG-06, BKG-07: cancel with `status`; staff must give a reason. BKG-11: staff move a booking
 * with `resourceId` and `startsAt` together, keeping its length.
 */
export const UpdateBooking = z
  .object({
    status: z.enum(BOOKING_STATUSES).optional(),
    cancelReason: z.string().trim().min(1).max(MAX_CANCEL_REASON_LENGTH).optional(),
    resourceId: Id.optional(),
    startsAt: Timestamp.optional(),
  })
  .refine((body) => (body.resourceId === undefined) === (body.startsAt === undefined), {
    message: "Send resourceId and startsAt together to move a booking",
    path: ["startsAt"],
  })
  .refine((body) => (body.status === undefined) !== (body.resourceId === undefined), {
    message: "Send either a new status or a new time, not both",
    path: ["status"],
  })
  .meta({ id: "UpdateBooking" });

export const BookingFilters = z.object({
  venueId: z.coerce.number().pipe(Id).optional(),
  resourceId: z.coerce.number().pipe(Id).optional(),
  customerId: z.coerce.number().pipe(Id).optional(),
  repeatSeriesId: z.coerce.number().pipe(Id).optional(),
  status: z.enum(BOOKING_STATUSES).optional(),
  /** Only bookings that end after this instant. */
  from: Timestamp.optional(),
  /** Only bookings that start before this instant. */
  to: Timestamp.optional(),
});

export const BOOKING_SORT_FIELDS = ["startsAt", "createdAt"] as const;

/** One start time of a resource, with the price of one slot from there. */
export const Slot = z
  .object({
    resourceId: Id,
    startsAt: Timestamp,
    endsAt: Timestamp,
    price: Money,
    free: z.boolean(),
  })
  .meta({ id: "Slot" });

/** Without `resourceId`, every bookable resource that matches `venueId` and `type`. */
export const AvailabilityFilters = z.object({
  /** The venue's local date. */
  date: LocalDate,
  resourceId: z.coerce.number().pipe(Id).optional(),
  venueId: z.coerce.number().pipe(Id).optional(),
  type: z.enum(RESOURCE_TYPES).optional(),
  free: QueryBoolean.optional(),
  /** Venue-local times: only slots that start at or after `from` and before `to`. */
  from: LocalTime.optional(),
  to: LocalTime.optional(),
  /** BKG-04: price and check this many of each resource's slots back to back from each start. */
  slots: z.coerce.number().pipe(z.number().int().min(1).max(MAX_SLOTS_PER_BOOKING)).optional(),
  /** BKG-11, staff only: this booking's own time counts as free, to move it. */
  movingBookingId: z.coerce.number().pipe(Id).optional(),
});

export const AVAILABILITY_SORT_FIELDS = ["startsAt"] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export type WalkInPayment = (typeof WALK_IN_PAYMENTS)[number];
export type WalkIn = z.output<typeof WalkIn>;
export type Booking = z.output<typeof Booking>;
export type CreateBooking = z.output<typeof CreateBooking>;
export type UpdateBooking = z.output<typeof UpdateBooking>;
export type BookingFilters = z.output<typeof BookingFilters>;
export type Slot = z.output<typeof Slot>;
export type AvailabilityFilters = z.output<typeof AvailabilityFilters>;
