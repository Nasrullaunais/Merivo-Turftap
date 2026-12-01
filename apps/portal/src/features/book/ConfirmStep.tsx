import { Skeleton, Spinner } from "@heroui/react";
import { amountDueOnline } from "@turftap/contract";
import type { Resource, Venue } from "@turftap/contract/client";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Hourglass } from "lucide-react";
import { useEffect, useEffectEvent } from "react";

import { BookingTicket } from "../../components/BookingTicket";
import { Journey } from "../../components/Journey";
import m from "../../i18n/en/booking";
import common from "../../i18n/en/common";
import { PriceLines } from "./PriceLines";
import { isAlreadyWaiting, isSlotGone, useBook } from "./useBook";
import { useQuote } from "./useQuote";
import { useWaitingBooking } from "./useWaitingBooking";

const MS_PER_MINUTE = 60_000;
const BUTTON_ARRIVES_MS = 700;

type Props = {
  resource: Resource;
  venue: Venue;
  startsAt: string;
  count: number;
  customerName?: string;
  onBooked: (bookingId: number) => void;
  /** The time went to someone else, or can't be booked any more. */
  onSlotGone: () => void;
};

/** BKG-02: one look at what is booked and what to pay now, then one press to book. */
export function ConfirmStep(props: Props) {
  const { resource, venue, startsAt, count, customerName, onBooked, onSlotGone } = props;
  const quote = useQuote(resource.id, startsAt, count, venue.timeZone);
  const book = useBook();
  const waiting = useWaitingBooking(isAlreadyWaiting(book.error));
  const endsAt = new Date(
    Date.parse(startsAt) + count * resource.slotMinutes * MS_PER_MINUTE,
  ).toISOString();
  const gone = useEffectEvent(onSlotGone);
  const limit = common.lengthOf(venue.paymentTimeLimitMinutes);
  const lost = quote.data === null || quote.data?.free === false || isSlotGone(book.error);

  useEffect(() => {
    if (lost) gone();
  }, [lost]);

  const confirm = () =>
    book.mutate(
      { body: { resourceId: resource.id, startsAt, slots: count } },
      { onSuccess: (reply) => onBooked(reply.data.id) },
    );

  const price = quote.data?.price;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-10">
      <div className="animate-tt-card-in [animation-delay:120ms]">
        <BookingTicket
          resource={resource}
          venueName={venue.name}
          startsAt={startsAt}
          endsAt={endsAt}
          timeZone={venue.timeZone}
          holder={customerName}
        />
      </div>

      <section className="tt-action-card tt-grain grid animate-tt-card-in gap-7 p-6 [animation-delay:240ms] sm:p-7 lg:sticky lg:top-24">
        {price ? (
          <PriceLines
            price={price}
            due={{ amount: amountDueOnline(price.amount, venue), currency: price.currency }}
            advancePercent={venue.advancePercent}
          />
        ) : (
          <div role="status" aria-label={m.loading} className="grid gap-4">
            <Skeleton className="h-3 w-16 rounded-full bg-white/15" />
            <Skeleton className="h-12 w-48 rounded-lg bg-white/15" />
            <Skeleton className="h-8 w-full rounded-full bg-white/15" />
            <Skeleton className="h-14 w-full rounded-lg bg-white/15" />
          </div>
        )}

        <div className="border-t border-white/15 pt-6">
          <Journey online={!venue.payAtVenue} at={0} timeLimit={limit} onBand />
          {!venue.payAtVenue && <p className="sr-only">{m.confirm.timeLimit(limit)}</p>}
        </div>

        {isAlreadyWaiting(book.error) ? (
          <AlreadyWaiting bookingId={waiting.data?.id} />
        ) : (
          <button
            type="button"
            onClick={() => !book.isPending && confirm()}
            disabled={!price || lost}
            aria-busy={book.isPending}
            className="tt-volt-button tt-volt-arrive w-full text-lg"
            style={{ "--tt-arrive-delay": `${BUTTON_ARRIVES_MS}ms` } as React.CSSProperties}
          >
            {m.confirm.submit}
            {book.isPending ? (
              <Spinner color="current" size="sm" />
            ) : (
              <ArrowRight size={20} aria-hidden />
            )}
          </button>
        )}
      </section>
    </div>
  );
}

/** BKG-02: only one booking may wait for payment, so the way forward is to finish that one. */
function AlreadyWaiting({ bookingId }: { bookingId?: number }) {
  return (
    <div
      role="alert"
      className="grid animate-tt-nudge justify-items-start gap-4 rounded-2xl bg-white/8 p-5 ring-1 ring-white/15"
    >
      <span className="grid size-12 -rotate-6 place-items-center rounded-2xl bg-[var(--tt-tone-watch)] text-cobalt-deep">
        <Hourglass size={22} aria-hidden />
      </span>
      <div className="grid gap-1">
        <h2 className="tt-display text-3xl">{m.waiting.title}</h2>
        <p className="text-sm text-pretty text-white/80">{m.waiting.body}</p>
      </div>
      {bookingId ? (
        <Link
          to="/bookings/$bookingId"
          params={{ bookingId }}
          className="tt-volt-button tt-volt-arrive w-full"
        >
          {m.waiting.open}
          <ArrowRight size={18} aria-hidden />
        </Link>
      ) : (
        <Skeleton className="h-13 w-full rounded-full bg-white/15" />
      )}
    </div>
  );
}
