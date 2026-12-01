import type { Booking, Membership, Resource, Venue } from "@turftap/contract/client";

import { offersOf, type Offer } from "../../components/sportLook";

const MS_PER_HOUR = 3_600_000;

/** BKG-06: whether a booking can still be cancelled here, and from when only by phone. */
export function cancelRules(booking: Booking, now: number) {
  const started = Date.parse(booking.startsAt) <= now;
  const cutOffAt = Date.parse(booking.startsAt) - booking.cancellationCutOffHours * MS_PER_HOUR;
  const canCancel =
    booking.status === "AWAITING_PAYMENT" || (booking.status === "CONFIRMED" && now < cutOffAt);
  const callInstead =
    !started &&
    (booking.status === "AWAITING_CHECK" || booking.status === "CONFIRMED") &&
    !canCancel;
  return { started, cutOffAt, canCancel, callInstead };
}

export const isLive = (booking: Booking) =>
  booking.status !== "CANCELLED" && booking.status !== "EXPIRED";

export const isFinishedMembership = ({ status }: { status: string }) =>
  status === "EXPIRED" || status === "CANCELLED" || status === "ENDED";

/** The booking drawn first and largest: one waiting for payment, else the soonest still to come. */
export function leadOf(bookings: Booking[]): Booking | undefined {
  const live = bookings.filter(isLive);
  return live.find((booking) => booking.status === "AWAITING_PAYMENT") ?? live[0];
}

/** MEM-04: the start of the next membership of the same plan, once this one has been renewed. */
export const nextStartOf = (membership: Membership, all: Membership[]) =>
  all
    .filter(
      (other) =>
        other.planId === membership.planId &&
        other.startsOn > membership.endsOn &&
        !isFinishedMembership(other),
    )
    .map((other) => other.startsOn)
    .sort()[0];

/** The one membership whose action is the thing to do now: pay for one first, else renew one. */
export function membershipFocusOf(all: Membership[], venues: Map<number, Venue>) {
  const unpaid = all.find((membership) => membership.status === "AWAITING_PAYMENT");
  if (unpaid) return unpaid.id;
  return all.find(
    (membership) =>
      membership.status === "ACTIVE" &&
      !nextStartOf(membership, all) &&
      venues.get(membership.venueId)?.payAtVenue === false,
  )?.id;
}

/** What floats over the band: the sports this customer books, else everything the business offers. */
export function playedOffers(
  bookings: Booking[],
  memberships: Membership[],
  resources: Map<number, Resource>,
  venues: Map<number, Venue>,
): Offer[] {
  const played = bookings.flatMap((booking) => {
    const resource = resources.get(booking.resourceId);
    return resource ? [resource] : [];
  });
  if (played.length > 0 || memberships.length > 0) {
    return offersOf(played, memberships.length > 0);
  }
  const anyGym = [...venues.values()].some((venue) => venue.hasGym);
  return offersOf([...resources.values()], anyGym);
}
