import type { ResourceType } from "@turftap/contract";
import { onVenueClock } from "@turftap/ui";
import type { ReactNode } from "react";

import common from "../i18n/en/common";
import m from "../i18n/en/booking";
import slots from "../i18n/en/slots";
import sports from "../i18n/en/sports";
import { OFFER_PHOTOS } from "./photos";
import { TYPE_ICONS } from "./resourceLook";
import { Flap, TicketField, TicketHeader, TicketStub } from "./TicketParts";

const MS_PER_MINUTE = 60_000;
const PIECE_START_MS = 380;
const PIECE_STAGGER_MS = 90;

type Props = {
  resource: { id: number; name: string; type: ResourceType; slotMinutes: number };
  venueName: string;
  startsAt: string;
  endsAt: string;
  timeZone: string;
  /** The customer's name on the stub. */
  holder?: string;
  /** Sits at the right of the stub, such as where the booking stands. */
  stamp?: ReactNode;
};

/** What is booked, drawn as a matchday ticket: the day, start to end on split-flap tiles, whose it is. */
export function BookingTicket({
  resource,
  venueName,
  startsAt,
  endsAt,
  timeZone,
  holder,
  stamp,
}: Props) {
  const Icon = TYPE_ICONS[resource.type];
  const minutes = (Date.parse(endsAt) - Date.parse(startsAt)) / MS_PER_MINUTE;
  const pieces = Math.max(1, Math.round(minutes / resource.slotMinutes));
  const { date } = onVenueClock(startsAt, timeZone);

  return (
    <div className="tt-ticket-shadow">
      <section className="tt-ticket group grid [--tt-stub:4.75rem]">
        <TicketHeader
          photoOf={{ resourceId: resource.id }}
          stock={OFFER_PHOTOS[resource.type][0]}
          alt={resource.name}
          kicker={
            <>
              <Icon size={14} aria-hidden />
              {sports.names[resource.type]}
            </>
          }
          title={resource.name}
          place={venueName}
          stamp={stamp}
        />

        <div className="grid gap-5 px-5 pt-5 pb-7">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
            <TicketField label={m.ticket.day}>
              <span className="tt-display text-3xl text-cobalt">{slots.shortDate(date)}</span>
            </TicketField>
            <TicketField label={m.ticket.length} end>
              <span className="tt-display text-3xl text-accent">{common.lengthOf(minutes)}</span>
            </TicketField>
          </div>

          <div className="grid grid-cols-[auto_minmax(1.5rem,1fr)_auto] items-center gap-2.5">
            <Flap {...clockParts(startsAt, timeZone)} delayMs={200} />
            <span className="flex gap-1" aria-hidden>
              {Array.from({ length: pieces }, (_, index) => (
                <span
                  key={index}
                  className="h-2 flex-1 origin-left animate-tt-grow rounded-full bg-accent"
                  style={{ animationDelay: `${PIECE_START_MS + index * PIECE_STAGGER_MS}ms` }}
                />
              ))}
            </span>
            <Flap {...clockParts(endsAt, timeZone)} delayMs={320} />
          </div>
          <span className="sr-only">{slots.range(startsAt, endsAt, timeZone)}</span>
        </div>

        <TicketStub holder={holder} seed={`${resource.id}${startsAt}${endsAt}`} />
      </section>
    </div>
  );
}

/** "6:00 PM" → "6:00" big and "PM" small. */
const clockParts = (instant: string, timeZone: string) => {
  const [big = "", small] = slots.clock(instant, timeZone).split(" ");
  return { big, small };
};

/** A calendar leaf: month on a band, the day's number big, the weekday under it. */
export function DayLeaf({ date }: { date: string }) {
  return (
    <div className="grid w-14 shrink-0 animate-tt-pop overflow-hidden rounded-xl text-center shadow-[inset_0_0_0_1px_var(--tt-line)] [animation-delay:80ms]">
      <span className="sr-only">{slots.shortDate(date)}</span>
      <span
        aria-hidden
        className="bg-accent py-0.5 text-[11px] font-semibold text-accent-foreground"
      >
        {slots.month(date)}
      </span>
      <span aria-hidden className="pt-1 text-xl leading-none font-bold tabular-nums">
        {slots.dayOfMonth(date)}
      </span>
      <span aria-hidden className="pb-1.5 text-[11px] font-medium text-muted">
        {slots.weekday(date)}
      </span>
    </div>
  );
}
