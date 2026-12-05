import type { Booking } from "@turftap/contract/client";
import { LoaderCircle } from "lucide-react";
import { useState } from "react";

import { arrivalDelay } from "../../components/look";
import type { Offer } from "../../components/sportLook";
import m from "../../i18n/en/myBookings";
import { useMyCustomer } from "../../lib/customer/useMyCustomer";
import { useNow } from "../../lib/time/useNow";
import { BookingCard } from "./BookingCard";
import { CardsLoading, Empty, Failed, NothingPast } from "./ListStates";
import { MembershipCard } from "./MembershipCard";
import { MineBand } from "./MineBand";
import {
  isFinishedMembership,
  isLive,
  leadOf,
  membershipFocusOf,
  nextStartOf,
  playedOffers,
} from "./mineLook";
import { SHOWS, type Show } from "./shows";
import { useMyMemberships, usePastBookings, useUpcomingBookings } from "./useMyBookings";
import { usePlaces } from "./usePlaces";

/** Cut-off and started checks move on while the page stays open. */
const CLOCK_TICK_MS = 30_000;
/** Cards arrive after the band's title and switch on first load; at once after a switch. */
const CARDS_FIRST_MS = 380;
/** The volt button lands last: after the cards on first load, soon after a switch. */
const VOLT_FIRST_MS = 900;
const VOLT_AFTER_SWITCH_MS = 260;

/** POR-04: the customer's bookings and memberships, one list at a time. */
export function MyBookings({ show }: { show: Show }) {
  const [openedAt] = useState(() => new Date().toISOString());
  const now = useNow(CLOCK_TICK_MS);
  const { venues, resources } = usePlaces();
  const customer = useMyCustomer({ enabled: true });
  const upcoming = useUpcomingBookings(openedAt);
  const past = usePastBookings(openedAt, show === "past");
  const memberships = useMyMemberships();

  const hasGym = [...(venues.data?.values() ?? [])].some((venue) => venue.hasGym);
  const showMemberships = hasGym || (memberships.data?.length ?? 0) > 0;
  const shown: Show = show === "memberships" && !showMemberships ? "upcoming" : show;
  const tabs = SHOWS.filter((tab) => tab !== "memberships" || showMemberships);
  const counts: Partial<Record<Show, number>> = {
    upcoming: upcoming.data?.filter(isLive).length,
    memberships: memberships.data?.filter((x) => x.status === "ACTIVE").length,
  };

  // The new list slides in from the side of the tab picked.
  const [seen, setSeen] = useState({ shown, from: "next", switched: false });
  if (seen.shown !== shown) {
    const from = SHOWS.indexOf(shown) > SHOWS.indexOf(seen.shown) ? "next" : "previous";
    setSeen({ shown, from, switched: true });
  }
  const startMs = seen.switched ? 0 : CARDS_FIRST_MS;

  const placesReady = venues.data && resources.data;
  // Settled once, so relics that have flown in never swap while the page is open.
  const [offers, setOffers] = useState<Offer[]>();
  if (!offers && placesReady && upcoming.data && memberships.data) {
    setOffers(playedOffers(upcoming.data, memberships.data, resources.data, venues.data));
  }
  const card = (booking: Booking, index: number, lead = false) => (
    <BookingCard
      key={booking.id}
      booking={booking}
      resource={resources.data?.get(booking.resourceId)}
      venue={venues.data?.get(booking.venueId)}
      now={now}
      lead={lead}
      style={arrivalDelay(index, startMs)}
    />
  );

  return (
    <>
      <MineBand
        name={customer.data?.name}
        upcoming={placesReady ? upcoming.data : undefined}
        venues={venues.data}
        offers={offers}
        now={now}
        tabs={tabs}
        shown={shown}
        counts={counts}
      />
      {/* The tickets' ball flies in from past the edge; on a phone that would widen the page (M27). */}
      <div className="tt-sheet min-h-[60vh] overflow-x-clip pt-8 pb-16 sm:pt-12">
        <div
          key={shown}
          style={
            {
              "--tt-volt-at": `${seen.switched ? VOLT_AFTER_SWITCH_MS : VOLT_FIRST_MS}ms`,
            } as React.CSSProperties
          }
          className={`mx-auto grid max-w-5xl items-start gap-5 px-4 md:grid-cols-2 ${
            seen.switched
              ? seen.from === "next"
                ? "animate-tt-from-next"
                : "animate-tt-from-previous"
              : ""
          }`}
        >
          {shown === "upcoming" &&
            (upcoming.isError ? (
              <Failed onRetry={() => void upcoming.refetch()} />
            ) : !upcoming.data || !placesReady ? (
              <Loading />
            ) : (
              <UpcomingList bookings={upcoming.data} card={card} />
            ))}

          {shown === "past" &&
            (past.isError ? (
              <Failed onRetry={() => void past.refetch()} />
            ) : !past.data || !placesReady ? (
              <Loading />
            ) : past.data.length === 0 ? (
              <NothingPast />
            ) : (
              <>
                {past.data.map((booking, index) => card(booking, index))}
                {past.hasNextPage && (
                  <button
                    type="button"
                    onClick={() => void past.fetchNextPage()}
                    disabled={past.isFetchingNextPage}
                    className="tt-mine-quiet mx-auto mt-2 md:col-span-2"
                  >
                    {past.isFetchingNextPage && (
                      <LoaderCircle size={16} aria-hidden className="animate-spin" />
                    )}
                    {m.older}
                  </button>
                )}
              </>
            ))}

          {shown === "memberships" &&
            (memberships.isError ? (
              <Failed onRetry={() => void memberships.refetch()} />
            ) : !memberships.data || !venues.data ? (
              <Loading passes />
            ) : memberships.data.length === 0 ? (
              <Empty
                text={m.empty.memberships}
                relics={["kettlebell", "stopwatch"]}
                to={{ search: { offer: "gym" }, hash: "venues" }}
              />
            ) : (
              [...memberships.data]
                .sort((a, b) => Number(isFinishedMembership(a)) - Number(isFinishedMembership(b)))
                .map((membership, index, all) => (
                  <MembershipCard
                    key={membership.id}
                    membership={membership}
                    venue={venues.data.get(membership.venueId)}
                    renewedFrom={nextStartOf(membership, all)}
                    focus={membership.id === membershipFocusOf(all, venues.data)}
                    relic={index === 0}
                    now={now}
                    style={arrivalDelay(index, startMs)}
                  />
                ))
            ))}
        </div>
      </div>
    </>
  );
}

function Loading({ passes }: { passes?: boolean }) {
  return (
    <div className="md:col-span-2">
      <CardsLoading passes={passes} />
    </div>
  );
}

/**
 * The booking to look at now goes first, large and cobalt; the rest follow by time, and cancelled
 * or expired ones wait quietly under their own heading.
 */
function UpcomingList({
  bookings,
  card,
}: {
  bookings: Booking[];
  card: (booking: Booking, index: number, lead?: boolean) => React.ReactNode;
}) {
  const lead = leadOf(bookings);
  const rest = bookings.filter((booking) => isLive(booking) && booking !== lead);
  const finished = bookings.filter((booking) => !isLive(booking));
  return (
    <>
      {lead ? (
        card(lead, 0, true)
      ) : (
        <Empty text={m.empty.upcoming} relics={["football", "stopwatch"]} to={{ hash: "sports" }} />
      )}
      {rest.map((booking, index) => card(booking, index + 1))}
      {finished.length > 0 && (
        <h2
          style={{ viewTransitionName: "tt-finished-heading" }}
          className="tt-display mt-6 text-3xl text-cobalt/60 md:col-span-2"
        >
          {m.finished}
        </h2>
      )}
      {finished.map((booking, index) => card(booking, rest.length + 1 + index))}
    </>
  );
}
