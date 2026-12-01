import type { Booking, Venue } from "@turftap/contract/client";
import { addDays, onVenueClock } from "@turftap/ui";

import { PHOTOS } from "../../components/photos";
import type { RelicSlot } from "../../components/relicLook";
import { RelicField } from "../../components/RelicField";
import type { Offer } from "../../components/sportLook";
import m from "../../i18n/en/myBookings";
import slots from "../../i18n/en/slots";
import { leadOf } from "./mineLook";
import type { Show } from "./shows";
import { ShowSwitch } from "./ShowSwitch";

/** Relics gather top right on phones and along the right half from 640px. */
const MINE_SLOTS: RelicSlot[] = [
  { x: 74, y: 42, size: 3.8, depth: 1, tilt: -14 },
  { x: 30, y: 22, size: 2, depth: 0.45, tilt: 24 },
  { x: 92, y: 84, size: 2.4, depth: 0.6, tilt: -10 },
];

const delay = (ms: number) => ({ "--tt-arrive-delay": `${ms}ms` }) as React.CSSProperties;

type Props = {
  name?: string;
  /** Upcoming bookings once loaded, to say what comes next. */
  upcoming?: Booking[];
  venues?: Map<number, Venue>;
  /** What floats; the relics fly in once it is known. */
  offers?: Offer[];
  now: number;
  tabs: readonly Show[];
  shown: Show;
  counts: Partial<Record<Show, number>>;
};

/** The top of My bookings: a hello with what comes next, and the switch between the lists. */
export function MineBand({ name, upcoming, venues, offers, now, tabs, shown, counts }: Props) {
  const line = upcoming && venues ? greeting(name, upcoming, venues, now) : undefined;
  return (
    <header className="tt-band tt-grain pt-16">
      <img src={PHOTOS.floodlights} alt="" className="tt-band-photo tt-photo-settle" />
      <div className="tt-band-shade" />
      {offers && (
        <RelicField
          offers={offers}
          slots={MINE_SLOTS}
          className="top-16 right-0 h-20 w-36 sm:inset-y-0 sm:left-1/2 sm:h-auto sm:w-auto"
        />
      )}
      <div className="relative z-10 mx-auto grid max-w-5xl gap-4 px-4 pt-6 pb-16 sm:gap-5 sm:pt-10 sm:pb-20">
        <h1 className="tt-display text-[2.75rem] uppercase sm:text-6xl lg:text-7xl">
          <span className="tt-line">
            <span style={{ "--tt-line-delay": "80ms" } as React.CSSProperties}>{m.title}</span>
          </span>
        </h1>
        <p
          className="min-h-14 max-w-sm text-lg text-pretty text-white/80 sm:min-h-7 sm:max-w-md"
          aria-live="polite"
        >
          {line && (
            <span key={line} className="tt-arrive block" style={delay(220)}>
              {line}
            </span>
          )}
        </p>
        <div className="tt-arrive mt-1" style={delay(320)}>
          <ShowSwitch tabs={tabs} shown={shown} counts={counts} />
        </div>
      </div>
    </header>
  );
}

function greeting(
  name: string | undefined,
  upcoming: Booking[],
  venues: Map<number, Venue>,
  now: number,
) {
  const hi = name ? `${m.greeting.hi(name.trim().split(/\s+/u)[0]!)} ` : "";
  const lead = leadOf(upcoming);
  if (!lead) return hi + m.greeting.none;
  if (lead.status === "AWAITING_PAYMENT") return hi + m.greeting.waiting;
  const timeZone = venues.get(lead.venueId)?.timeZone ?? "UTC";
  const day = onVenueClock(lead.startsAt, timeZone).date;
  const today = onVenueClock(new Date(now), timeZone).date;
  const time = slots.clock(lead.startsAt, timeZone);
  const when =
    day === today
      ? m.greeting.today(time)
      : day === addDays(today, 1)
        ? m.greeting.tomorrow(time)
        : m.greeting.on(slots.shortDate(day), time);
  return hi + m.greeting.next(when);
}
