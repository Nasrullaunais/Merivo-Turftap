import { Link } from "@tanstack/react-router";
import { phoneShown } from "@turftap/contract";
import type { Booking, Venue } from "@turftap/contract/client";
import { formatMoney, onVenueClock } from "@turftap/ui";
import { ArrowRight, CircleCheck, Phone, ScanSearch, Store } from "lucide-react";

import common from "../../i18n/en/common";
import m from "../../i18n/en/myBookings";
import slots from "../../i18n/en/slots";
import { cancelRules } from "./mineLook";
import { PayTimer } from "./PayTimer";

const MINUTES_PER_HOUR = 60;

type Props = {
  booking: Booking;
  venue: Venue | undefined;
  now: number;
  /** Drawn on the cobalt ticket, where the one thing to press is volt. */
  onCobalt: boolean;
  /** This booking's payment is the thing to do now. */
  focus: boolean;
  confirming: boolean;
  onAskCancel: () => void;
  cancelButton: React.RefObject<HTMLButtonElement | null>;
};

/** POR-04: what the customer can do about a booking now, under its tear. */
export function BookingActions(props: Props) {
  const { booking, venue, now, onCobalt, focus, confirming, onAskCancel, cancelButton } = props;
  const { cutOffAt, canCancel, callInstead } = cancelRules(booking, now);
  const timeZone = venue?.timeZone ?? "UTC";
  const tone = onCobalt ? "tt-mine-tone-on" : "tt-tone-text";
  const quiet = onCobalt ? "tt-mine-glass" : "tt-mine-quiet";

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <div className="grid min-w-0 flex-1 basis-52 gap-1">
        {booking.status === "AWAITING_PAYMENT" && booking.expiresAt && (
          <PayTimer expiresAt={booking.expiresAt} onCobalt={onCobalt} />
        )}
        {booking.status === "AWAITING_CHECK" && (
          <span className={`tt-tone-busy ${tone} flex items-center gap-2 text-sm font-semibold`}>
            <ScanSearch size={16} aria-hidden className="shrink-0" />
            {m.checking}
          </span>
        )}
        {booking.status === "CONFIRMED" &&
          (booking.balance.amount === 0 ? (
            <span className={`tt-tone-good ${tone} flex items-center gap-2 text-sm font-semibold`}>
              <CircleCheck size={16} aria-hidden className="shrink-0" />
              {m.paid}
            </span>
          ) : (
            <span
              className={`flex items-center gap-2 text-sm font-semibold tabular-nums ${onCobalt ? "text-white" : "text-cobalt"}`}
            >
              <Store size={16} aria-hidden className="shrink-0" />
              {m.balance(formatMoney(booking.balance))}
            </span>
          ))}
        {booking.status === "CONFIRMED" && canCancel && (
          <span className={`text-xs ${onCobalt ? "text-white/65" : "text-muted"}`}>
            {m.cancelUntil(
              slots.clock(new Date(cutOffAt).toISOString(), timeZone),
              slots.shortDate(onVenueClock(new Date(cutOffAt), timeZone).date),
            )}
          </span>
        )}
        {callInstead && (
          <span className={`text-xs text-pretty ${onCobalt ? "text-white/65" : "text-muted"}`}>
            {booking.status === "AWAITING_CHECK"
              ? m.callToCancel.checking
              : m.callToCancel.pastCutOff(
                  common.lengthOf(booking.cancellationCutOffHours * MINUTES_PER_HOUR),
                )}
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2 max-sm:w-full max-sm:justify-end">
        {canCancel && (
          <button
            ref={cancelButton}
            type="button"
            aria-expanded={confirming}
            onClick={onAskCancel}
            className={quiet}
          >
            {m.cancel}
          </button>
        )}
        {callInstead && venue && (
          <a href={`tel:${venue.phone}`} className={quiet}>
            <Phone size={15} aria-hidden />
            {m.call(phoneShown(venue.phone))}
          </a>
        )}
        {booking.status === "AWAITING_PAYMENT" && (
          <Link
            to="/bookings/$bookingId"
            params={{ bookingId: booking.id }}
            className={
              focus && onCobalt
                ? "tt-volt-button tt-volt-arrive tt-mine-volt-lands min-h-11 px-5 text-[0.9375rem] max-sm:flex-1"
                : "tt-mine-sky"
            }
          >
            {m.sendReceipt}
            <ArrowRight size={17} aria-hidden />
          </Link>
        )}
      </div>
    </div>
  );
}
