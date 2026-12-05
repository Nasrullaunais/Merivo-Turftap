import type { Booking, Resource, Venue } from "@turftap/contract/client";
import { addDays, formatMoney, onVenueClock } from "@turftap/ui";
import { ArrowDownToLine, ArrowUpToLine, Ban, LayoutGrid, MapPin, Moon, Plus } from "lucide-react";
import type { CSSProperties } from "react";
import { useId, useState } from "react";

import { BOOKING_TONES } from "../../components/bookingLook";
import { CardGrid } from "../../components/CardGrid";
import { EmptyState } from "../../components/EmptyState";
import { HUE_CLASS, sweepIndex, TONE_CLASS } from "../../components/look";
import { TYPE_ICONS } from "../../components/resourceLook";
import { SkeletonCards } from "../../components/SkeletonRows";
import { StateDot } from "../../components/StatePill";
import { TopicTile } from "../../components/TopicTile";
import bookings from "../../i18n/en/bookings";
import m from "../../i18n/en/today";
import {
  type DayPart,
  dayProgress,
  minutesBetween,
  progressOf,
  type ResourceNow,
  type VenueDay,
} from "./todayModel";

const CARD_MIN = "17rem";
const STRIP_DELAY_MS = 200;

type ResourceDay = ResourceNow & { parts: DayPart[] };
const SKELETON_CARDS = 4;

type Props = {
  now: Date;
  venueCards: { day: VenueDay; resources: ResourceDay[] }[] | undefined;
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
                <TopicTile hue="place" icon={MapPin} size={26} className="rounded-lg" />
                {day.venue.name}
                <span className="text-sm font-normal text-muted">{resources.length}</span>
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
  "relative grid w-full content-start gap-1.5 rounded-2xl px-3.5 py-3 text-start outline-none tt-t1 focus-visible:ring-2 focus-visible:ring-focus";
const PRESSABLE = `${PART} cursor-pointer hover:bg-[var(--tt-hover)] active:scale-[0.99]`;
const LABEL = "text-xs font-medium text-muted";

type CardProps = {
  card: ResourceDay;
  day: VenueDay;
  now: Date;
  onBooking: (booking: Booking) => void;
  onFree: (() => void) | undefined;
  landed: number | undefined;
};

const keyOfNow = ({ now }: ResourceDay) => {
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
      className="relative flex w-full flex-col overflow-hidden tt-surface transition-[box-shadow,border-color] duration-(--tt-dur-2) hover:border-[var(--tt-line-strong)] hover:shadow-[var(--tt-shadow-raised)]"
    >
      {landed !== undefined && (
        <span
          key={landed}
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] tt-landed"
        />
      )}
      <header className="flex items-center gap-3 px-4 pt-4">
        <TopicTile hue="place" icon={TYPE_ICONS[resource.type]} size={36} className="rounded-xl" />
        <span className="min-w-0 flex-1 truncate font-semibold">{resource.name}</span>
      </header>
      <DayStrip parts={card.parts} day={day} now={now} />
      <div className="mx-2 min-h-[5.5rem]">
        <div key={nowKey} className={nowKey === first.nowKey ? undefined : "animate-tt-move-up"}>
          <NowPart
            date={day.shown?.date}
            card={card}
            now={now}
            timeZone={timeZone}
            onBooking={onBooking}
            onFree={onFree}
          />
        </div>
      </div>
      <div className="mx-2 mb-2 min-h-[4.25rem]">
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
              <MidnightNote booking={next} date={nextDay ?? day.shown?.date} timeZone={timeZone} />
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

/** D-112: "From Fri 23:00" or "Continues to 01:00" when a booking crosses into or out of `date`. */
function MidnightNote({
  booking,
  date,
  timeZone,
}: {
  booking: Booking;
  date: string | undefined;
  timeZone: string;
}) {
  if (!date) return null;
  const start = onVenueClock(booking.startsAt, timeZone);
  const end = onVenueClock(booking.endsAt, timeZone);
  const note = "flex items-center gap-1 text-xs font-medium text-muted tabular-nums";
  if (start.date < date)
    return (
      <span className={note}>
        <ArrowUpToLine aria-hidden size={12} />
        {m.fromBefore(start.date, m.clock(booking.startsAt, timeZone))}
      </span>
    );
  if (end.date > addDays(date, 1) || (end.date > date && end.minute > 0))
    return (
      <span className={note}>
        <ArrowDownToLine aria-hidden size={12} />
        {m.continuesTo(m.clock(booking.endsAt, timeZone))}
      </span>
    );
  return null;
}

type NowProps = {
  date: string | undefined;
  card: ResourceNow;
  now: Date;
  timeZone: string;
  onBooking: (booking: Booking) => void;
  onFree: (() => void) | undefined;
};

function NowPart({ date, card, now, timeZone, onBooking, onFree }: NowProps) {
  const state = card.now;
  switch (state.kind) {
    case "playing": {
      const { booking } = state;
      return (
        <button
          type="button"
          className={`${PART} cursor-pointer bg-accent-soft hover:bg-[color-mix(in_oklab,var(--accent)_16%,transparent)] active:scale-[0.99]`}
          onClick={() => onBooking(booking)}
        >
          <span className="flex items-baseline justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-accent-soft-foreground">
              <LiveDot />
              {m.now}
            </span>{" "}
            <span className="text-xs font-medium tabular-nums">
              {m.minutesLeft(minutesBetween(now, booking.endsAt))}
            </span>
          </span>{" "}
          <span className="truncate font-semibold">{booking.customerName}</span>{" "}
          <MidnightNote booking={booking} date={date} timeZone={timeZone} />
          <span className="block h-2 overflow-hidden rounded-full bg-[var(--tt-panel)]">
            <span
              className="block h-full rounded-full bg-gradient-to-r from-[color-mix(in_oklab,var(--accent)_55%,white)] to-accent transition-[width] duration-1000 ease-(--tt-ease)"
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
          className={`${PART} group cursor-pointer border border-dashed border-[color-mix(in_oklab,var(--accent)_40%,transparent)] hover:border-solid hover:bg-accent-soft active:scale-[0.99]`}
          onClick={onFree}
        >
          <span className={LABEL}>{m.now}</span>{" "}
          <span className="flex items-center gap-2 font-semibold text-accent tt-t1 group-hover:text-accent-soft-foreground group-active:text-accent-soft-foreground">
            <span className="flex-1">
              {state.until ? m.freeUntil(m.clock(state.until, timeZone)) : m.freeAllDay}
            </span>
            <span
              aria-hidden
              className="grid size-7 place-items-center rounded-full bg-accent text-accent-foreground opacity-0 transition-[opacity,rotate,scale] duration-(--tt-dur-2) group-hover:rotate-90 group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100"
            >
              <Plus size={16} strokeWidth={2.5} />
            </span>
          </span>
        </button>
      );
    case "blocked":
      return (
        <div className={`${PART} tt-striped ${TONE_CLASS.off}`}>
          <span className={LABEL}>{m.now}</span>
          <span className="flex items-center gap-2 font-medium text-muted">
            <Ban aria-hidden size={16} />
            {m.blockedUntil(m.clock(state.until, timeZone))}
          </span>
        </div>
      );
    case "closed":
      return (
        <div className={`${PART} bg-[var(--tt-field)]`}>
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

function LiveDot() {
  return (
    <span aria-hidden className="relative grid size-2 place-items-center">
      <span className="absolute inset-0 animate-tt-breathe rounded-full bg-accent" />
      <span className="size-2 rounded-full bg-accent" />
    </span>
  );
}

/** The shown day from opening to closing: bookings in their state's tone, Blocked Times striped. */
function DayStrip({ parts, day, now }: { parts: DayPart[]; day: VenueDay; now: Date }) {
  const { shown } = day;
  if (!shown) return <div className="h-12" />;
  const progress = dayProgress(day, now);
  const booked = parts.filter((part) => part.kind === "booking").length;
  const span = (part: DayPart): CSSProperties => ({
    left: `${part.from * 100}%`,
    width: `${(part.to - part.from) * 100}%`,
  });
  return (
    <div className="grid gap-1 px-4 pt-3 pb-2">
      <div
        role="img"
        aria-label={m.dayBooked(booked)}
        className="relative h-3.5 overflow-hidden rounded-md bg-[var(--tt-field)]"
      >
        <div
          className={`absolute inset-0 origin-left animate-tt-grow ${HUE_CLASS.booking}`}
          style={{ animationDelay: `${STRIP_DELAY_MS}ms` }}
        >
          {parts.map((part) =>
            part.kind === "booking" ? (
              <span
                key={part.booking.id}
                className={`absolute inset-y-0 rounded-[4px] bg-[var(--tt-tone)] ring-1 ring-[var(--tt-panel)] ${TONE_CLASS[BOOKING_TONES[part.booking.status]]}`}
                style={span(part)}
              />
            ) : (
              <span
                key={`${part.kind}-${part.key}`}
                className={`absolute inset-y-0 rounded-[4px] tt-striped bg-[var(--tt-hover)] ${TONE_CLASS.off}`}
                style={span(part)}
              />
            ),
          )}
          {progress !== undefined && (
            <span
              className="absolute inset-y-0 left-0 bg-[var(--tt-panel)]/55"
              style={{ width: `${progress * 100}%` }}
            />
          )}
        </div>
        {progress !== undefined && progress > 0 && progress < 1 && (
          <span
            aria-hidden
            className="absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full bg-[var(--tt-tone-bad)] transition-[left] duration-1000"
            style={{ left: `${progress * 100}%` }}
          />
        )}
      </div>
      <div aria-hidden className="flex justify-between text-[11px] text-muted tabular-nums">
        <span>{shown.hours.opens}</span>
        <span>{shown.hours.closes}</span>
      </div>
    </div>
  );
}
