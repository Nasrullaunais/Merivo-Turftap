import { daysFrom } from "@turftap/ui";
import { Dumbbell } from "lucide-react";
import type { ReactNode } from "react";

import m from "../i18n/en/memberships";
import slots from "../i18n/en/slots";
import sports from "../i18n/en/sports";
import { OFFER_PHOTOS } from "./photos";
import { Flap, TicketField, TicketHeader, TicketStub } from "./TicketParts";

type Props = {
  planName: string;
  venueName: string;
  /** The first and last day it can be used, both included. */
  startsOn: string;
  endsOn: string;
  holder?: string;
  stamp?: ReactNode;
};

/** MEM-02: a membership drawn like a booking's ticket: first day to last day, and whose it is. */
export function MembershipTicket({ planName, venueName, startsOn, endsOn, holder, stamp }: Props) {
  return (
    <div className="tt-ticket-shadow">
      <section className="tt-ticket group grid [--tt-stub:4.75rem]">
        <TicketHeader
          stock={OFFER_PHOTOS.GYM[0]}
          alt=""
          kicker={
            <>
              <Dumbbell size={14} aria-hidden />
              {sports.names.GYM}
            </>
          }
          title={planName}
          place={venueName}
          stamp={stamp}
        />

        <div className="grid grid-cols-[auto_minmax(2.5rem,1fr)_auto] items-end gap-2.5 px-5 pt-5 pb-7">
          <Day label={m.ticket.from} date={startsOn} delayMs={200} />
          <div className="grid gap-2 pb-6">
            <span
              key={`${startsOn}-${endsOn}`}
              className="tt-display animate-tt-pop justify-self-center text-2xl whitespace-nowrap text-accent"
            >
              {m.days(daysFrom(startsOn, endsOn) + 1)}
            </span>
            <span
              aria-hidden
              className="block h-2 origin-left animate-tt-grow rounded-full bg-accent [animation-delay:380ms]"
            />
          </div>
          <Day label={m.ticket.to} date={endsOn} delayMs={320} end />
          <span className="sr-only">
            {m.ticket.range(slots.shortDate(startsOn), slots.shortDate(endsOn))}
          </span>
        </div>

        <TicketStub holder={holder} seed={`${planName}${startsOn}${endsOn}`} />
      </section>
    </div>
  );
}

type DayProps = { label: string; date: string; delayMs: number; end?: boolean };

/** "From", then the day of the month and the month on a flap, the weekday under it. */
function Day({ label, date, delayMs, end = false }: DayProps) {
  return (
    <TicketField label={label} end={end}>
      <Flap big={slots.dayOfMonth(date)} small={slots.month(date)} delayMs={delayMs} />
      <span aria-hidden className="text-sm font-semibold text-muted">
        {slots.weekday(date)}
      </span>
    </TicketField>
  );
}
