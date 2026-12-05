import { CENTS_PER_RUPEE, type Money } from "@turftap/contract";

import { BadRequest, constraintErrors, Conflict, Forbidden, NotFound } from "../../lib/errors";

const MINUTES_PER_HOUR = 60;

/** "3 hours", "1 hour 30 minutes", "45 minutes". */
function lengthOf(minutes: number) {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  const parts = [
    hours > 0 && `${hours} hour${hours === 1 ? "" : "s"}`,
    rest > 0 && `${rest} minutes`,
  ];
  return parts.filter(Boolean).join(" ");
}

export const bookingErrors = {
  notFound: (id: number) => new NotFound("tt_bkg_001", `Booking ${id} was not found`),
  slotTaken: () => new Conflict("tt_bkg_002", "That slot was just taken. Please pick another time"),
  alreadyAwaitingPayment: () =>
    new Conflict(
      "tt_bkg_003",
      "You already have a booking waiting for payment. Pay for it or cancel it first",
    ),
  notBookable: () =>
    new Conflict("tt_bkg_004", "That time can't be booked. Please pick a free slot"),
  noCustomerRecord: () =>
    new Conflict("tt_bkg_005", "Please add your name before your first booking"),
  pastCancellationCutOff: (venueName: string, venuePhone: string) =>
    new Conflict(
      "tt_bkg_006",
      `It's too late to cancel online. Please call ${venueName} on ${venuePhone}`,
    ),
  cancelReasonMissing: () =>
    new BadRequest("tt_bkg_007", "Please give a reason for cancelling", [
      { field: "cancelReason", message: "Required when staff cancel a booking" },
    ]),
  walkInMissing: () =>
    new BadRequest("tt_bkg_008", "Please give the customer's name, phone and how they pay", [
      { field: "walkIn", message: "Required when staff book" },
    ]),
  seriesClashes: (dates: string[]) =>
    new Conflict(
      "tt_bkg_009",
      `These weeks aren't free: ${dates.join(", ")}. Skip them or pick another time`,
      dates,
    ),
  seriesNotFound: (id: number) => new NotFound("tt_bkg_010", `Repeat Series ${id} was not found`),
  priceChanged: (price: Money) =>
    new Conflict(
      "tt_bkg_012",
      `The price is now ${price.currency} ${(price.amount / CENTS_PER_RUPEE).toLocaleString("en-US")}. Please confirm the new price`,
    ),
  longerThanOnline: (
    resource: { name: string; longestOnlineMinutes: number },
    venue: { name: string; phone: string },
  ) =>
    new BadRequest(
      "tt_bkg_013",
      `Online bookings of ${resource.name} can be up to ${lengthOf(resource.longestOnlineMinutes)}. For longer, please call ${venue.name} on ${venue.phone}`,
      [{ field: "slots", message: `At most ${lengthOf(resource.longestOnlineMinutes)}` }],
    ),
  notMovable: () =>
    new Conflict(
      "tt_bkg_014",
      "Only a confirmed or unpaid booking that hasn't started yet can be moved",
    ),
  moveToOtherKind: () =>
    new BadRequest(
      "tt_bkg_015",
      "A booking moves only to a resource of the same kind at the same venue",
      [{ field: "resourceId", message: "Must be the same kind, at the same venue" }],
    ),
  endedNeedsOwner: () =>
    new Forbidden("tt_bkg_016", "This booking has ended, so only the Owner can cancel it"),
  seriesAllSkipped: () =>
    new BadRequest("tt_bkg_011", "Every week is skipped, so there is nothing to book", [
      { field: "skipDates", message: "Must leave at least one week" },
    ]),
};

constraintErrors({
  bookings_no_overlap: bookingErrors.slotTaken,
  bookings_one_awaiting_payment: bookingErrors.alreadyAwaitingPayment,
});
