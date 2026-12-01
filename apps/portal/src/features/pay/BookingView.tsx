import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { Booking, Resource, Venue } from "@turftap/contract/client";
import { getBookingQueryKey } from "@turftap/contract/client/react-query";
import { formatMoney } from "@turftap/ui";
import { ArrowRight } from "lucide-react";
import { useEffect } from "react";

import { BOOKING_ICONS, BOOKING_TONES } from "../../components/bookingLook";
import { BookingTicket } from "../../components/BookingTicket";
import { GlassPill } from "../../components/GlassPill";
import { Journey } from "../../components/Journey";
import m from "../../i18n/en/booking";
import { useNow } from "../../lib/time/useNow";
import { Outcome } from "./Outcome";
import { WaitingForPayment } from "./WaitingForPayment";

const TICK_MS = 1000;

type Props = { booking: Booking; resource: Resource; venue: Venue };

/** PAY-01, PAY-02: what the customer does next with a booking, or where it stands. */
export function BookingView({ booking, resource, venue }: Props) {
  const now = useNow(TICK_MS);
  const queryClient = useQueryClient();
  const leftMs = booking.expiresAt ? Date.parse(booking.expiresAt) - now : Infinity;
  const timedOut = booking.status === "AWAITING_PAYMENT" && leftMs <= 0;
  const view = timedOut ? "EXPIRED" : booking.status;

  useEffect(() => {
    if (timedOut)
      void queryClient.invalidateQueries({
        queryKey: getBookingQueryKey({ path: { id: booking.id } }),
      });
  }, [timedOut, booking.id, queryClient]);

  const offers = [resource.type];
  const ticket = (
    <BookingTicket
      resource={resource}
      venueName={venue.name}
      startsAt={booking.startsAt}
      endsAt={booking.endsAt}
      timeZone={venue.timeZone}
      holder={booking.customerName}
      stamp={
        <GlassPill key={view} tone={BOOKING_TONES[view]} live={view === "AWAITING_PAYMENT"}>
          {m.status[view]}
        </GlassPill>
      }
    />
  );

  if (view === "AWAITING_PAYMENT") {
    return (
      <WaitingForPayment
        key={view}
        offers={offers}
        payable={booking}
        paysFor={{ bookingId: booking.id }}
        leftMs={leftMs}
        venue={venue}
        ticket={ticket}
      />
    );
  }

  const again = (label: string) => (
    <Link
      to="/resources/$resourceId"
      params={{ resourceId: resource.id }}
      className="tt-volt-button tt-volt-arrive text-lg"
      style={{ "--tt-arrive-delay": "520ms" } as React.CSSProperties}
    >
      {label}
      <ArrowRight size={20} aria-hidden />
    </Link>
  );
  const outcome = {
    AWAITING_CHECK: { ...m.done.checking },
    CONFIRMED: {
      title: m.done.booked.title,
      body:
        booking.balance.amount > 0
          ? m.done.booked.balance(formatMoney(booking.balance))
          : m.done.booked.paid,
    },
    EXPIRED: { ...m.done.expired, action: again(m.done.expired.again) },
    CANCELLED: {
      title: m.done.cancelled.title,
      body: booking.cancelReason ? m.done.cancelled.reason(booking.cancelReason) : undefined,
    },
  }[view];

  const online = booking.amountDue.amount > 0;
  const journeyAt =
    view === "AWAITING_CHECK" ? 3 : view === "CONFIRMED" ? (online ? 4 : 2) : undefined;
  return (
    <Outcome
      key={view}
      offers={offers}
      tone={BOOKING_TONES[view]}
      icon={BOOKING_ICONS[view]}
      {...outcome}
      journey={
        journeyAt !== undefined && (
          <Journey online={online} at={journeyAt} checking={view === "AWAITING_CHECK"} />
        )
      }
      ticket={ticket}
    />
  );
}
