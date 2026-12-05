import {
  amountDueOnline,
  type Booking,
  type BookingStatus,
  type BookingFilters,
  type CreateBooking,
  formatMoney,
  type HistoryAction,
  HOLDING_STATUSES,
  type Money,
  type UpdateBooking,
  type WalkIn,
} from "@turftap/contract";

import { channelOf } from "../../lib/auth/channel";
import type { AuthContext } from "../../lib/auth/context";
import { transaction } from "../../lib/db";
import { httpErrors } from "../../lib/errors";
import { type ListQuery, statusChangedMeanwhile } from "../../lib/resource";
import { daysWindow, describeInstant, wallClockAt } from "../../lib/time";
import { WHATSAPP_TEMPLATES, type WhatsAppTemplate } from "../../ports/messaging-channel";
import * as customersService from "../customers/customers.service";
import * as historyService from "../history/history.service";
import * as notificationsService from "../notifications/notifications.service";
import * as recordedPaymentsService from "../payments/recorded-payments.service";
import * as resourcesService from "../venues/resources.service";
import * as venuesService from "../venues/venues.service";
import * as availabilityService from "./availability.service";
import { bookingErrors } from "./bookings.errors";
import { bookingReminderJob, expireBookingJob } from "./bookings.jobs";
import * as bookingsRepository from "./bookings.repository";
import { bookingTransitions } from "./bookings.transitions";

type BookingSort = "startsAt" | "createdAt";
type StoredBooking = Omit<
  Booking,
  "bankAccount" | "customerName" | "customerPhone" | "paid" | "balance"
>;
type Details = { contact: { name: string; phone: string }; paidCents: number };
type Venue = Awaited<ReturnType<typeof venuesService.get>>;

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const BOOKING_REMINDER_HOURS = 3;

const isCustomerSide = (auth: AuthContext) =>
  auth.actor === "customer" || auth.actor === "assistant";

const scopeOf = (auth: AuthContext): bookingsRepository.BookingScope =>
  isCustomerSide(auth)
    ? { venueIds: undefined, ownCustomerId: auth.customerId ?? null }
    : { venueIds: auth.venueIds };

/** Read as the system, which also sees turned-off venues, so a waiting booking still shows where to pay. */
const venueOf = (auth: AuthContext, venueId: number) =>
  venuesService.get({ actor: "system", tenantId: auth.tenantId }, venueId);

const waitsForPayment = (booking: StoredBooking) => booking.status === "AWAITING_PAYMENT";
const holdsSlots = (booking: StoredBooking) =>
  (HOLDING_STATUSES as readonly string[]).includes(booking.status);

/** Who the booking is for, what is paid and left (PAY-08), and bank details (PAY-01). */
function replyOf(booking: StoredBooking, { contact, paidCents }: Details, venue?: Venue): Booking {
  const { currency } = booking.price;
  const balanceCents = holdsSlots(booking) ? booking.price.amount - paidCents : 0;
  return {
    ...booking,
    customerName: contact.name,
    customerPhone: contact.phone,
    paid: { amount: paidCents, currency },
    balance: { amount: balanceCents, currency },
    bankAccount: waitsForPayment(booking) ? (venue?.bankAccount ?? null) : null,
  };
}

async function detailsOf(auth: AuthContext, bookings: StoredBooking[]) {
  const contacts = await customersService.contactsOf(
    auth.tenantId,
    bookings.map((booking) => booking.customerId),
  );
  const paidFor = await recordedPaymentsService.paidFor(
    auth,
    bookings.map((booking) => booking.id),
  );
  return (booking: StoredBooking): Details => ({
    contact: contacts.get(booking.customerId)!,
    paidCents: paidFor(booking.id),
  });
}

type BookingAction = Extract<HistoryAction, `booking.${string}`>;

export const recordChange = (
  auth: AuthContext,
  action: BookingAction,
  before: StoredBooking | null,
  after: StoredBooking,
  reason?: string | null,
) =>
  historyService.record(auth, {
    action,
    subject: after,
    venueId: after.venueId,
    changes: historyService.changesOf(before, after),
    reason,
  });

/** Locked, so the History of the change starts from what it really changed. */
const lockedOf = (auth: AuthContext, id: number) =>
  bookingsRepository.findById(auth.tenantId, id, scopeOf(auth), "update");

const detailsOfOne = async (auth: AuthContext, booking: StoredBooking) =>
  (await detailsOf(auth, [booking]))(booking);

export async function list(
  auth: AuthContext,
  { filters, page }: ListQuery<BookingFilters, BookingSort>,
) {
  const found = await bookingsRepository.list(auth.tenantId, scopeOf(auth), filters, page);
  const details = await detailsOf(auth, found.content);
  const venues = new Map<number, Promise<Venue>>();
  const content = await Promise.all(
    found.content.map(async (booking) => {
      if (!waitsForPayment(booking)) return replyOf(booking, details(booking));
      if (!venues.has(booking.venueId)) venues.set(booking.venueId, venueOf(auth, booking.venueId));
      return replyOf(booking, details(booking), await venues.get(booking.venueId));
    }),
  );
  return { ...found, content };
}

/** With `lock`, changes to the booking and payments on it wait until this transaction ends. */
export async function get(auth: AuthContext, id: number, lock?: "update") {
  const booking = await bookingsRepository.findById(auth.tenantId, id, scopeOf(auth), lock);
  if (!booking) throw bookingErrors.notFound(id);
  const details = await detailsOfOne(auth, booking);
  if (!waitsForPayment(booking)) return replyOf(booking, details);
  return replyOf(booking, details, await venueOf(auth, booking.venueId));
}

function ownCustomerIdOf(auth: AuthContext): number {
  if (!isCustomerSide(auth)) throw bookingErrors.walkInMissing();
  if (auth.customerId === undefined) throw bookingErrors.noCustomerRecord();
  return auth.customerId;
}

/** A length in the resource's slots (a new booking) or in minutes (a move keeps its length). */
type Asked = Pick<CreateBooking, "resourceId" | "startsAt" | "price"> &
  ({ slots: number } | { minutes: number });

/**
 * The time asked for, priced. Someone else's booking in the way means it was just taken. A booking
 * being moved doesn't stand in its own way (BKG-11).
 */
async function quoteFor(auth: AuthContext, input: Asked, now: Date, movingBookingId?: number) {
  const resource = await resourcesService.get(auth, input.resourceId, "update");
  const venue = await venuesService.get(auth, resource.venueId);
  const minutes = "minutes" in input ? input.minutes : input.slots * resource.slotMinutes;
  if (isCustomerSide(auth) && minutes > resource.longestOnlineMinutes)
    throw bookingErrors.longerThanOnline(resource, venue);
  const { date, minute } = wallClockAt(input.startsAt, venue.timeZone);
  const day = await availabilityService.loadDay(auth, resource.id, date, movingBookingId);
  const end = minute + minutes;
  const slot = availabilityService.quote(day, minute, end, now);
  if (slot.startsAt.getTime() !== input.startsAt.getTime()) throw bookingErrors.notBookable();
  if (slot.free) {
    const shown = input.price;
    if (shown && (shown.amount !== slot.price.amount || shown.currency !== slot.price.currency))
      throw bookingErrors.priceChanged(slot.price);
    return { resource, venue, slot };
  }
  const freeButForBookings = availabilityService.quote({ ...day, booked: [] }, minute, end, now);
  throw freeButForBookings.free ? bookingErrors.slotTaken() : bookingErrors.notBookable();
}

/**
 * BKG-02: an online booking of one or more back-to-back slots. The resource stays locked from
 * the free-slot check to the insert, so a booking or Blocked Time saved meanwhile waits.
 */
export async function create(auth: AuthContext, input: CreateBooking) {
  if (input.walkIn) return createWalkIn(auth, input, input.walkIn);
  const customerId = ownCustomerIdOf(auth);
  const now = new Date();
  return transaction(async () => {
    const { resource, venue, slot } = await quoteFor(auth, input, now);
    const expiresAt = venue.payAtVenue
      ? null
      : new Date(now.getTime() + venue.paymentTimeLimitMinutes * MS_PER_MINUTE);
    const booking = await bookingsRepository.insert(auth.tenantId, {
      venueId: venue.id,
      resourceId: resource.id,
      customerId,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      status: venue.payAtVenue ? "CONFIRMED" : "AWAITING_PAYMENT",
      channel: channelOf(auth),
      priceAmount: slot.price.amount,
      priceCurrency: slot.price.currency,
      amountDue: amountDueOnline(slot.price.amount, venue),
      expiresAt,
      cancellationCutOffHours: venue.cancellationCutOffHours,
    });
    await recordChange(auth, "booking.created", null, booking);
    if (booking.status === "CONFIRMED") await queueReminder(auth, booking);
    if (expiresAt)
      await expireBookingJob.queue(
        { tenantId: auth.tenantId, bookingId: booking.id },
        { startAfter: expiresAt },
      );
    return replyOf(booking, await detailsOfOne(auth, booking), venue);
  });
}

/**
 * BKG-04: staff book for someone at the desk or on the phone. Confirmed straight away, with no
 * Advance and no expiry; a cash walk-in pays the full price in the same transaction.
 */
async function createWalkIn(auth: AuthContext, input: CreateBooking, walkIn: WalkIn) {
  if (isCustomerSide(auth)) throw httpErrors.notAllowed();
  return transaction(async () => {
    const { resource, venue, slot } = await quoteFor(auth, input, new Date());
    const customer = await customersService.findOrCreateByPhone(
      auth,
      walkIn.customerPhone,
      walkIn.customerName,
    );
    const booking = await bookingsRepository.insert(auth.tenantId, {
      venueId: venue.id,
      resourceId: resource.id,
      customerId: customer.id,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      status: "CONFIRMED",
      channel: channelOf(auth),
      priceAmount: slot.price.amount,
      priceCurrency: slot.price.currency,
      amountDue: 0,
      expiresAt: null,
      cancellationCutOffHours: venue.cancellationCutOffHours,
    });
    await recordChange(auth, "booking.created", null, booking);
    await queueReminder(auth, booking);
    if (walkIn.payment === "CASH")
      await recordedPaymentsService.recordWalkInCash(auth, { bookingId: booking.id }, booking);
    return replyOf(booking, await detailsOfOne(auth, booking));
  });
}

/**
 * PAY-02: a Transfer Receipt arrived, so the booking waits for a Receipt Check instead of expiring.
 * Called by payments inside the transaction that saves the receipt, after locking the booking.
 */
export async function receiptSent(auth: AuthContext, id: number) {
  const before = await lockedOf(auth, id);
  const booking = await bookingsRepository.setStatus(
    auth.tenantId,
    id,
    "AWAITING_PAYMENT",
    "AWAITING_CHECK",
  );
  if (!before || !booking) throw statusChangedMeanwhile();
  await recordChange(auth, "booking.receipt-sent", before, booking);
}

/**
 * PAY-04: an accepted receipt confirms the booking; one cancelled meanwhile stays cancelled.
 * Called by payments inside the transaction that saves the Receipt Check.
 */
export async function receiptAccepted(
  auth: AuthContext,
  id: number,
  short?: { received: Money; leftToPay: Money },
) {
  const before = await lockedOf(auth, id);
  if (before?.status !== "AWAITING_CHECK") return;
  const confirmed = (await bookingsRepository.setStatus(
    auth.tenantId,
    id,
    "AWAITING_CHECK",
    "CONFIRMED",
  ))!;
  await recordChange(auth, "booking.confirmed", before, confirmed);
  await queueReminder(auth, confirmed);
  if (!short) return tellCustomer(auth, confirmed, WHATSAPP_TEMPLATES.bookingConfirmed);
  await tellCustomer(auth, confirmed, WHATSAPP_TEMPLATES.bookingConfirmedPartPaid, [
    formatMoney(short.received),
    formatMoney(short.leftToPay),
  ]);
}

/** BKG-10: call when a booking becomes confirmed. No reminder if its time has already passed. */
export async function queueReminder(auth: AuthContext, booking: { id: number; startsAt: Date }) {
  const remindAt = new Date(booking.startsAt.getTime() - BOOKING_REMINDER_HOURS * MS_PER_HOUR);
  if (remindAt.getTime() <= Date.now()) return;
  await bookingReminderJob.queue(
    { tenantId: auth.tenantId, bookingId: booking.id, startsAt: booking.startsAt.toISOString() },
    { startAfter: remindAt },
  );
}

/**
 * PAY-05: a rejected receipt reopens the booking with a fresh Payment Time Limit, or cancels it if
 * the customer already has another booking waiting for payment (D-07). Called like receiptAccepted.
 */
export async function receiptRejected(auth: AuthContext, id: number, reason: string) {
  const booking = await lockedOf(auth, id);
  if (booking?.status !== "AWAITING_CHECK") return;
  if (await bookingsRepository.hasOtherAwaitingPayment(auth.tenantId, booking.customerId, id)) {
    const cancelled = await bookingsRepository.setStatus(
      auth.tenantId,
      id,
      "AWAITING_CHECK",
      "CANCELLED",
      { cancelReason: reason },
    );
    if (!cancelled) throw statusChangedMeanwhile();
    await recordChange(auth, "booking.cancelled", booking, cancelled, reason);
    await tellCustomer(auth, cancelled, WHATSAPP_TEMPLATES.bookingCancelled, [reason]);
    return;
  }
  const venue = await venueOf(auth, booking.venueId);
  const expiresAt = new Date(Date.now() + venue.paymentTimeLimitMinutes * MS_PER_MINUTE);
  const reopened = await bookingsRepository.setStatus(
    auth.tenantId,
    id,
    "AWAITING_CHECK",
    "AWAITING_PAYMENT",
    { expiresAt },
  );
  if (!reopened) throw statusChangedMeanwhile();
  await recordChange(auth, "booking.reopened", booking, reopened, reason);
  await expireBookingJob.queue(
    { tenantId: auth.tenantId, bookingId: id },
    { startAfter: expiresAt },
  );
  await tellCustomer(auth, reopened, WHATSAPP_TEMPLATES.receiptRejected, [
    reason,
    describeInstant(expiresAt, venue.timeZone),
  ]);
}

const isPastCancellationCutOff = (booking: StoredBooking, now: Date) =>
  booking.startsAt.getTime() - now.getTime() <= booking.cancellationCutOffHours * MS_PER_HOUR;

/** A WhatsApp message about the booking: its venue, resource and start time, then `more`. */
export async function tellCustomer(
  auth: AuthContext,
  booking: StoredBooking,
  template: WhatsAppTemplate,
  more: string[] = [],
) {
  const system: AuthContext = { actor: "system", tenantId: auth.tenantId };
  const [venue, resource] = await Promise.all([
    venuesService.get(system, booking.venueId),
    resourcesService.get(system, booking.resourceId),
  ]);
  await notificationsService.notifyCustomer(auth, {
    customerId: booking.customerId,
    template,
    values: [venue.name, resource.name, describeInstant(booking.startsAt, venue.timeZone), ...more],
  });
}

/** BKG-06, BKG-07, BKG-11: a PATCH either cancels the booking or moves it. */
export function update(auth: AuthContext, id: number, input: UpdateBooking) {
  const { resourceId, startsAt } = input;
  if (resourceId !== undefined && startsAt !== undefined)
    return move(auth, id, { resourceId, startsAt });
  return cancel(auth, id, input.status!, input.cancelReason ?? null);
}

/**
 * BKG-06, BKG-07: cancelling frees the slots. Customers and the Assistant may cancel a confirmed
 * booking only before its Cancellation Cut-off; staff cancel any booking, with a reason. Once it
 * has ended, only the Owner may (D-116).
 */
async function cancel(
  auth: AuthContext,
  id: number,
  status: BookingStatus,
  cancelReason: string | null,
) {
  const booking = await bookingsRepository.findById(auth.tenantId, id, scopeOf(auth));
  if (!booking) throw bookingErrors.notFound(id);
  bookingTransitions.check(auth.actor, booking.status, status);
  if (auth.actor === "staff" && !cancelReason) throw bookingErrors.cancelReasonMissing();
  const now = new Date();
  if (
    isCustomerSide(auth) &&
    booking.status === "CONFIRMED" &&
    isPastCancellationCutOff(booking, now)
  ) {
    const venue = await venueOf(auth, booking.venueId);
    throw bookingErrors.pastCancellationCutOff(venue.name, venue.phone);
  }
  if (booking.endsAt <= now && auth.role !== "OWNER") throw bookingErrors.endedNeedsOwner();
  return transaction(async () => {
    const before = await lockedOf(auth, id);
    if (before?.status !== booking.status) throw statusChangedMeanwhile();
    const cancelled = await bookingsRepository.setStatus(
      auth.tenantId,
      id,
      booking.status,
      status,
      { cancelReason },
    );
    if (!cancelled) throw statusChangedMeanwhile();
    await recordChange(auth, "booking.cancelled", before, cancelled, cancelReason);
    if (auth.actor === "staff" && cancelReason)
      await tellCustomer(auth, cancelled, WHATSAPP_TEMPLATES.bookingCancelled, [cancelReason]);
    return replyOf(cancelled, await detailsOfOne(auth, cancelled));
  });
}

const MOVABLE_STATUSES: readonly StoredBooking["status"][] = ["AWAITING_PAYMENT", "CONFIRMED"];

/**
 * BKG-11: staff move a booking that hasn't started to a free time of the same length, on a
 * resource of the same kind at the same venue. The price is worked out again; no message is sent.
 */
async function move(auth: AuthContext, id: number, to: { resourceId: number; startsAt: Date }) {
  if (auth.actor !== "staff") throw httpErrors.notAllowed();
  const now = new Date();
  return transaction(async () => {
    const before = await lockedOf(auth, id);
    if (!before) throw bookingErrors.notFound(id);
    if (!MOVABLE_STATUSES.includes(before.status) || before.startsAt <= now)
      throw bookingErrors.notMovable();
    const [from, target] = await Promise.all([
      resourcesService.get(auth, before.resourceId),
      resourcesService.get(auth, to.resourceId),
    ]);
    if (target.venueId !== before.venueId || target.type !== from.type)
      throw bookingErrors.moveToOtherKind();
    const minutes = (before.endsAt.getTime() - before.startsAt.getTime()) / MS_PER_MINUTE;
    const { venue, slot } = await quoteFor(auth, { ...to, minutes }, now, id);
    const unchanged =
      to.resourceId === before.resourceId && slot.startsAt.getTime() === before.startsAt.getTime();
    if (unchanged) return get(auth, id);
    const moved = await bookingsRepository.move(auth.tenantId, id, before.status, {
      resourceId: to.resourceId,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      priceAmount: slot.price.amount,
      amountDue: waitsForPayment(before)
        ? amountDueOnline(slot.price.amount, venue)
        : before.amountDue.amount,
    });
    if (!moved) throw statusChangedMeanwhile();
    await recordChange(auth, "booking.moved", before, moved);
    if (moved.status === "CONFIRMED") await queueReminder(auth, moved);
    return replyOf(moved, await detailsOfOne(auth, moved), venue);
  });
}

/** PLA-04: how many real bookings each tenant has starting in [from, to). */
export function countStartingBetweenAcrossTenants(from: Date, to: Date) {
  return bookingsRepository.countStartingBetweenAcrossTenants(from, to);
}

/** SUM-02, SUM-05: bookings per resource, status, Channel and venue-clock start day (D-77). */
export async function countPerDay(auth: AuthContext, venueId: number, from: string, to: string) {
  const { timeZone } = await venuesService.get(auth, venueId);
  const window = daysWindow(from, to, timeZone);
  return bookingsRepository.countPerDay(auth.tenantId, venueId, timeZone, window);
}

/** SUM-02: the venue's bookings holding time from `from` to `to`, by start. */
export async function holdingAtVenue(auth: AuthContext, venueId: number, from: string, to: string) {
  const { timeZone } = await venuesService.get(auth, venueId);
  return bookingsRepository.listHoldingAtVenue(
    auth.tenantId,
    venueId,
    daysWindow(from, to, timeZone),
  );
}
