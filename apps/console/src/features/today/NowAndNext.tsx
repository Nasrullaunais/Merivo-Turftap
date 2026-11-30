import type { Booking, Resource, Venue } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";
import { Ban, LayoutGrid, MapPin, Moon, Plus } from "lucide-react";
import { useId, useState } from "react";

import { BOOKING_TONES } from "../../components/bookingLook";
import { CardGrid } from "../../components/CardGrid";
import { EmptyState } from "../../components/EmptyState";
import { sweepIndex } from "../../components/look";
import { TYPE_ICONS } from "../../components/resourceLook";
import { SkeletonCards } from "../../components/SkeletonRows";
import { StateDot } from "../../components/StatePill";
import { TopicTile } from "../../components/TopicTile";
import bookings from "../../i18n/en/bookings";
import m from "../../i18n/en/today";
import { minutesBetween, progressOf, type ResourceNow, type VenueDay } from "./todayModel";

const CARD_MIN = "16rem";
const SKELETON_CARDS = 4;

type Props = {
  now: Date;
  venueCards: { day: VenueDay; resources: ResourceNow[] }[] | undefined;
  onBooking: (booking: Booking, resource: Resource, venue: Venue) => void;
  /** A free resource was pressed; it starts a walk-in there. Missing for roles that can't book. */
  onFree?: (resource: Resource) => void;
  /** A booking just made here; its resource's card plays `tt-landed`. */
  landed?: Booking;
};

/** TOD-03: a card per resource with who is on it now and who comes next, under each venue. */
export function NowAndNext({ now, venueCards, onBooking, onFree, landed }: Props) {
  const headingId = useId();
  const withResources = venueCards?.filter((venue) => venue.resources.length > 0);
  const isMany = (venueCards?.length ?? 0) > 1;

  return (
    <section aria-labelledby={headingId} className="grid gap-3">
      <h2 id={headingId} className="text-lg font-semibold tracking-tight">
        {m.nowAndNext}
      </h2>
      {!withResources ? (
        <SkeletonCards label={m.loadingNowAndNext} min={CARD_MIN} cards={SKELETON_CARDS} />
      ) : withResources.length === 0 ? (
        <EmptyState hue="place" icon={LayoutGrid}>
          {m.noResources}
        </EmptyState>
      ) : (
        withResources.map(({ day, resources }) => (
          <div key={day.venue.id} className="grid gap-3">
            {isMany && (
              <h3 className="flex items-center gap-2 pt-1 font-semibold">
                <TopicTile hue="place" icon={MapPin} size={24} />
                {day.venue.name}
              </h3>
            )}
            <CardGrid label={day.venue.name} min={CARD_MIN}>
              {resources.map((card, index) => (
                <li
                  key={card.resource.id}
                  style={sweepIndex(index)}
                  className="flex animate-tt-card-in [animation-delay:calc(min(var(--i),11)*30ms)]"
                >
                  <ResourceCard
                    card={card}
                    day={day}
                    now={now}
                    onBooking={(booking) => onBooking(booking, card.resource, day.venue)}
                    onFree={onFree && (() => onFree(card.resource))}
                    landed={landed?.resourceId === card.resource.id ? landed.id : undefined}
                  />
                </li>
              ))}
            </CardGrid>
          </div>
        ))
      )}
    </section>
  );
}

const PART =
  "relative grid w-full content-start gap-1.5 px-3 py-2.5 text-start outline-none tt-t1 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset";
const PRESSABLE = `${PART} cursor-pointer active:bg-[var(--tt-hover)] hover:bg-[var(--tt-hover)]`;
const LABEL = "text-xs text-muted";

type CardProps = {
  card: ResourceNow;
  day: VenueDay;
  now: Date;
  onBooking: (booking: Booking) => void;
  onFree: (() => void) | undefined;
  landed: number | undefined;
};

const keyOfNow = ({ now }: ResourceNow) => {
  if (now.kind === "playing") return `playing-${now.booking.id}`;
  if (now.kind === "free") return `free-${now.until}`;
  if (now.kind === "blocked") return `blocked-${now.until}`;
  return `closed-${now.opensAt?.getTime()}`;
};

function ResourceCard({ card, day, now, onBooking, onFree, landed }: CardProps) {
  const { resource, next, nextDay } = card;
  const timeZone = day.venue.timeZone;
  const nowKey = keyOfNow(card);
  const nextKey = next?.id ?? "none";
  // A card that changes after it arrived moves the next booking up into "Now".
  const [first] = useState({ nowKey, nextKey });

  return (
    <article
      aria-label={resource.name}
      className="relative flex w-full flex-col overflow-hidden tt-panel"
    >
      {landed !== undefined && (
        <span
          key={landed}
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] tt-landed"
        />
      )}
      <header className="flex items-center gap-2.5 px-3 pt-3 pb-1">
        <TopicTile hue="place" icon={TYPE_ICONS[resource.type]} size={28} />
        <span className="min-w-0 flex-1 truncate font-medium">{resource.name}</span>
      </header>
      <div className="min-h-[5.75rem]">
        <div key={nowKey} className={nowKey === first.nowKey ? undefined : "animate-tt-move-up"}>
          <NowPart
            card={card}
            now={now}
            timeZone={timeZone}
            onBooking={onBooking}
            onFree={onFree}
          />
        </div>
      </div>
      <div className="min-h-[4.25rem] border-t border-[var(--tt-line)]">
        <div key={nextKey} className={nextKey === first.nextKey ? undefined : "animate-tt-rise"}>
          {next ? (
            <button type="button" className={PRESSABLE} onClick={() => onBooking(next)}>
              <span className="flex items-baseline justify-between gap-2">
                <span className={LABEL}>{m.next}</span>{" "}
                <span className="text-xs font-medium tabular-nums">
                  {nextDay
                    ? m.onDay(nextDay, m.clock(next.startsAt, timeZone))
                    : m.startsIn(
                        minutesBetween(now, next.startsAt),
                        m.clock(next.startsAt, timeZone),
                      )}
                </span>
              </span>{" "}
              <span className="truncate font-medium">{next.customerName}</span>{" "}
              {next.status !== "CONFIRMED" && (
                <StateDot tone={BOOKING_TONES[next.status]} label={bookings.states[next.status]} />
              )}
            </button>
          ) : (
            <div className={PART}>
              <span className={LABEL}>{m.next}</span>
              <span className="text-sm text-muted">
                {card.now.kind === "closed" ? m.nothingBooked : m.nothingNext}
              </span>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

type NowProps = {
  card: ResourceNow;
  now: Date;
  timeZone: string;
  onBooking: (booking: Booking) => void;
  onFree: (() => void) | undefined;
};

function NowPart({ card, now, timeZone, onBooking, onFree }: NowProps) {
  const state = card.now;
  switch (state.kind) {
    case "playing": {
      const { booking } = state;
      return (
        <button type="button" className={PRESSABLE} onClick={() => onBooking(booking)}>
          <span className="flex items-baseline justify-between gap-2">
            <span className={LABEL}>{m.now}</span>{" "}
            <span className="text-xs font-medium tabular-nums">
              {m.minutesLeft(minutesBetween(now, booking.endsAt))}
            </span>
          </span>{" "}
          <span className="truncate font-semibold">{booking.customerName}</span>{" "}
          <span className="block h-1.5 overflow-hidden rounded-full bg-[var(--tt-field)]">
            <span
              className="block h-full rounded-full bg-accent transition-[width] duration-1000 ease-(--tt-ease)"
              style={{ width: `${progressOf(booking, now) * 100}%` }}
            />
          </span>
          {booking.status !== "CONFIRMED" ? (
            <StateDot
              tone={BOOKING_TONES[booking.status]}
              label={bookings.states[booking.status]}
            />
          ) : (
            booking.balance.amount > 0 && (
              <StateDot tone="watch" label={m.balance(formatMoney(booking.balance))} />
            )
          )}
        </button>
      );
    }
    case "free":
      if (!onFree)
        return (
          <div className={PART}>
            <span className={LABEL}>{m.now}</span>
            <span className="font-semibold text-accent">
              {state.until ? m.freeUntil(m.clock(state.until, timeZone)) : m.freeAllDay}
            </span>
          </div>
        );
      return (
        <button
          type="button"
          className={`${PART} group cursor-pointer hover:bg-accent-soft active:bg-accent-soft`}
          onClick={onFree}
        >
          <span className={LABEL}>{m.now}</span>{" "}
          <span className="flex items-center gap-2 font-semibold text-accent group-hover:text-accent-soft-foreground group-active:text-accent-soft-foreground">
            <span className="flex-1">
              {state.until ? m.freeUntil(m.clock(state.until, timeZone)) : m.freeAllDay}
            </span>
            <Plus
              aria-hidden
              size={18}
              className="opacity-0 transition-[opacity,rotate] duration-(--tt-dur-2) group-hover:rotate-90 group-hover:opacity-100 group-focus-visible:opacity-100"
            />
          </span>
        </button>
      );
    case "blocked":
      return (
        <div className={PART}>
          <span className={LABEL}>{m.now}</span>
          <span className="flex items-center gap-2 font-medium text-muted">
            <Ban aria-hidden size={16} />
            {m.blockedUntil(m.clock(state.until, timeZone))}
          </span>
        </div>
      );
    case "closed":
      return (
        <div className={PART}>
          <span className={LABEL}>{m.now}</span>
          <span className="flex items-center gap-2 font-medium text-muted">
            <Moon aria-hidden size={16} />
            {!state.opensAt
              ? m.closed
              : state.opensOn
                ? m.opensOn(state.opensOn, m.clock(state.opensAt, timeZone))
                : m.opensAt(m.clock(state.opensAt, timeZone))}
          </span>
        </div>
      );
  }
}
