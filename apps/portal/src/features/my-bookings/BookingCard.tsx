import { Link } from "@tanstack/react-router";
import type { Booking, Resource, Venue } from "@turftap/contract/client";
import { onVenueClock } from "@turftap/ui";
import { ArrowRight, MapPin, Store } from "lucide-react";
import { useRef, useState } from "react";

import { BOOKING_ICONS, BOOKING_TONES } from "../../components/bookingLook";
import { TONE_CLASS } from "../../components/look";
import { OFFER_PHOTOS, PHOTOS } from "../../components/photos";
import { PhotoFill } from "../../components/PhotoFill";
import { Relic } from "../../components/Relic";
import { relicsFor } from "../../components/relicLook";
import { TYPE_ICONS } from "../../components/resourceLook";
import bookingText from "../../i18n/en/booking";
import common from "../../i18n/en/common";
import m from "../../i18n/en/myBookings";
import slots from "../../i18n/en/slots";
import { BookingActions } from "./BookingActions";
import { CancelPanel } from "./CancelPanel";
import { cancelRules } from "./mineLook";
import { Leaf, Times } from "./TicketParts";
import { useCancelBooking } from "./useCancelBooking";

const MS_PER_MINUTE = 60_000;
const FACE_LINK =
  "tt-mine-face rounded-[inherit] outline-none focus-visible:ring-3 focus-visible:ring-inset";

type Props = {
  booking: Booking;
  resource: Resource | undefined;
  venue: Venue | undefined;
  now: number;
  /** Drawn first and largest, on cobalt: the booking to look at now. */
  lead?: boolean;
  style?: React.CSSProperties;
};

/** POR-04: one booking as a ticket: what, when and its state, with what can be done about it now. */
export function BookingCard({ booking, resource, venue, now, lead = false, style }: Props) {
  const [confirming, setConfirming] = useState(false);
  const cancel = useCancelBooking(booking.id);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const timeZone = venue?.timeZone ?? "UTC";
  const Stamp = BOOKING_ICONS[booking.status];
  const TypeIcon = resource ? TYPE_ICONS[resource.type] : Store;
  const name = resource?.name ?? m.someResource;
  const finished = booking.status === "CANCELLED" || booking.status === "EXPIRED";
  const { started, canCancel } = cancelRules(booking, now);
  const hasActions = !finished && !started;
  const minutes = (Date.parse(booking.endsAt) - Date.parse(booking.startsAt)) / MS_PER_MINUTE;
  const date = onVenueClock(booking.startsAt, timeZone).date;

  const close = () => {
    setConfirming(false);
    cancelButton.current?.focus();
  };

  const actions = hasActions && (
    <BookingActions
      booking={booking}
      venue={venue}
      now={now}
      onCobalt={lead}
      focus={lead && booking.status === "AWAITING_PAYMENT"}
      confirming={confirming}
      onAskCancel={() => setConfirming(true)}
      cancelButton={cancelButton}
    />
  );
  const question = canCancel && (
    <CancelPanel
      title={m.confirmCancel.title}
      body={m.confirmCancel.body}
      paid={booking.paid}
      open={confirming}
      cancelling={cancel.isPending}
      onKeep={close}
      onCancel={() => cancel.mutateAsync()}
    />
  );
  const pill = (
    <span
      key={booking.status}
      className={`${TONE_CLASS[BOOKING_TONES[booking.status]]} ${lead ? "tt-mine-pill" : "tt-pill"} animate-tt-pop`}
    >
      <Stamp size={13} aria-hidden />
      {bookingText.status[booking.status]}
    </span>
  );
  const spoken = (
    <span className="sr-only">
      {m.when(slots.range(booking.startsAt, booking.endsAt, timeZone), common.lengthOf(minutes))}
    </span>
  );
  const link = { to: "/bookings/$bookingId", params: { bookingId: booking.id } } as const;

  if (lead) {
    return (
      <article
        aria-label={name}
        style={{ viewTransitionName: `tt-booking-${booking.id}`, ...style }}
        className="tt-mine-cobalt group animate-tt-card-in md:col-span-2"
      >
        <div className="tt-mine-photo">
          <PhotoFill
            photoOf={resource ? { resourceId: resource.id } : undefined}
            stock={resource ? OFFER_PHOTOS[resource.type][0] : PHOTOS.stadiumNight}
            alt=""
          />
        </div>
        {resource && (
          <Relic
            kind={relicsFor([resource.type], 1)[0]!}
            className="tt-mine-relic -top-8 right-4 w-[4.5rem] sm:right-8 sm:w-24"
          />
        )}
        <div className="grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,22rem)]">
          <Link
            {...link}
            className={`${FACE_LINK} grid content-start gap-5 p-5 focus-visible:ring-volt sm:p-7`}
          >
            <div className="flex items-center gap-4 pr-12 sm:pr-24 md:pr-0">
              <Leaf date={date} look="glass" />
              <div className="grid min-w-0 gap-1.5">
                <h3 className="tt-display line-clamp-2 text-[2.1rem] text-balance sm:text-[2.6rem]">
                  {name}
                </h3>
                {venue && (
                  <p className="flex items-center gap-1.5 truncate text-sm text-white/75">
                    <MapPin size={15} aria-hidden className="shrink-0" />
                    {venue.name}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-end justify-between gap-3">
              <div className="grid gap-2.5">
                <Times
                  startsAt={booking.startsAt}
                  endsAt={booking.endsAt}
                  timeZone={timeZone}
                  big
                />
                <div className="flex flex-wrap items-center gap-2">
                  {pill}
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-white/85 ring-1 ring-white/20">
                    {common.lengthOf(minutes)}
                  </span>
                </div>
              </div>
              <span className="tt-mine-go" data-on="cobalt">
                <ArrowRight size={19} aria-hidden />
              </span>
            </div>
            {spoken}
          </Link>
          {hasActions && (
            <>
              <div
                aria-hidden
                className="tt-mine-tear [--tt-tear:rgb(255_255_255/0.28)] md:hidden"
              />
              <div
                aria-hidden
                className="tt-mine-tear-v hidden [--tt-tear:rgb(255_255_255/0.28)] md:block"
              />
              <div className="grid content-center gap-3 py-2 md:py-4">
                <div className="px-5 py-3 sm:px-7">{actions}</div>
                {question}
              </div>
            </>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      aria-label={name}
      data-finished={finished}
      style={{ viewTransitionName: `tt-booking-${booking.id}`, ...style }}
      className="tt-mine-ticket animate-tt-card-in"
    >
      <Link
        {...link}
        className={`${FACE_LINK} grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-4 p-4 focus-visible:ring-accent sm:p-5`}
      >
        <Leaf date={date} look={finished || started ? "quiet" : "solid"} />
        <div className="grid min-w-0 gap-1">
          <h3 className="flex min-w-0 items-center gap-2 font-bold tracking-tight">
            <TypeIcon size={17} aria-hidden className="shrink-0 text-accent" />
            <span className="truncate">{name}</span>
          </h3>
          {venue && (
            <p className="flex items-center gap-1 truncate text-sm text-muted">
              <MapPin size={14} aria-hidden className="shrink-0" />
              {venue.name}
            </p>
          )}
          <div className={`mt-1 ${finished ? "text-muted" : "text-cobalt"}`}>
            <Times startsAt={booking.startsAt} endsAt={booking.endsAt} timeZone={timeZone} />
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {pill}
            <span className="text-xs font-medium text-muted">{common.lengthOf(minutes)}</span>
          </div>
          {spoken}
        </div>
        <span className="tt-mine-go self-center">
          <ArrowRight size={18} aria-hidden />
        </span>
      </Link>
      {hasActions && (
        <>
          <div aria-hidden className="tt-mine-tear" />
          <div className="px-4 py-4 sm:px-5">{actions}</div>
        </>
      )}
      {question}
    </article>
  );
}
