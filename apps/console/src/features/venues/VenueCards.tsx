import { Tooltip } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import type { Venue } from "@turftap/contract/client";
import { weekdayOf } from "@turftap/ui";
import { ArrowRight, CalendarDays, Dumbbell, MapPin, PowerOff } from "lucide-react";
import { Focusable } from "react-aria-components";

import { CARD_LINK, CardCell, CardGrid, LIVELY_CORNER } from "../../components/CardGrid";
import { useGlide } from "../../components/useGlide";
import { EmptyState } from "../../components/EmptyState";
import { SkeletonCards } from "../../components/SkeletonRows";
import { StatePill } from "../../components/StatePill";
import { countByType } from "../../components/resourceLook";
import { TypeCounts } from "../../components/TypeCounts";
import { VenueScene } from "../../components/VenueScene";
import { usePresence } from "../../components/usePresence";
import m from "../../i18n/en/venues";
import { useVenueToday } from "../../lib/time/useVenueToday";
import { FirstVenue } from "./FirstVenue";
import { MiniWeek } from "./MiniWeek";
import { OpenPill } from "./OpenPill";
import { ReadyRing } from "./ReadyRing";
import { useVenueFacts } from "./useVenueFacts";
import { useVenues } from "./useVenues";
import type { StepKey } from "./venueModel";

const CARD_MIN = "20rem";
const CARD_STAGGER_MS = 90;

/** Which steps toward bookings this person can take themselves. */
export type CanFinish = Partial<Record<StepKey, boolean>>;

/** The venues as cards: what each holds, whether it's open now, and its next step to bookings. */
type Props = {
  canFinish: CanFinish;
  /** Owners: with no venue yet, the page becomes the road to a first booking. */
  onAdd?: () => void;
};

export function VenueCards({ canFinish, onAdd }: Props) {
  const { data: venues, isPending } = useVenues();
  if (isPending) return <SkeletonCards label={m.loading} min={CARD_MIN} cover />;
  if (!venues?.length && onAdd) return <FirstVenue onAdd={onAdd} />;
  if (!venues?.length)
    return (
      <EmptyState hue="place" icon={MapPin}>
        {m.none}
      </EmptyState>
    );
  return <Cards venues={venues} canFinish={canFinish} />;
}

function Cards({ venues, canFinish }: { venues: Venue[]; canFinish: CanFinish }) {
  // Turned-off venues go last: they're kept for their past bookings, not worked on.
  const sorted = [...venues].sort((a, b) => Number(b.active) - Number(a.active));
  const shown = usePresence(sorted, (venue) => venue.id);
  const glide = useGlide<HTMLDivElement>();
  return (
    <div ref={glide}>
      <CardGrid label={m.title} min={CARD_MIN}>
        {shown.map((present, index) => (
          <CardCell
            key={present.key}
            glide={present.key}
            corner={LIVELY_CORNER}
            present={present}
            index={index}
          >
            <VenueCard venue={present.item} delay={index * CARD_STAGGER_MS} canFinish={canFinish} />
          </CardCell>
        ))}
      </CardGrid>
    </div>
  );
}

type CardProps = { venue: Venue; delay: number; canFinish: CanFinish };

function VenueCard({ venue, delay, canFinish }: CardProps) {
  const facts = useVenueFacts(venue);
  const todayDate = useVenueToday(venue.timeZone);
  const today = todayDate ? weekdayOf(todayDate) : undefined;
  return (
    <article
      className={`group relative flex w-full flex-col overflow-hidden rounded-[20px] tt-card ${venue.active ? "" : "opacity-70"}`}
    >
      <div className="relative h-36 overflow-hidden tt-glow tt-hue-place bg-[color-mix(in_oklab,var(--tt-hue)_5%,var(--tt-panel))]">
        {facts.cover ? (
          <img
            src={facts.cover.url}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full animate-tt-fade object-cover transition-[scale] duration-700 ease-(--tt-ease) group-hover:scale-105"
          />
        ) : (
          facts.working && (
            <VenueScene
              types={countByType(facts.working).map(([type]) => type)}
              hasGym={venue.hasGym}
              delay={delay}
              className="absolute inset-0 m-auto h-[82%] opacity-60 transition-[scale,opacity] duration-700 ease-(--tt-ease) group-hover:scale-105 group-hover:opacity-90"
            />
          )
        )}
        <span className="absolute start-3 top-3 rounded-full bg-[var(--tt-panel)] shadow-sm">
          {venue.active ? (
            facts.open && <OpenPill state={facts.open} />
          ) : (
            <StatePill tone="off" icon={PowerOff} label={m.ready.turnedOff} className="h-7 px-3" />
          )}
        </span>
      </div>
      <span
        aria-hidden
        className="relative z-[2] -mt-6 ms-4 size-12 tt-tile-solid tt-hue-place ring-4 ring-[var(--tt-panel)]"
      >
        <MapPin size={22} />
      </span>
      <div className="flex items-start gap-4 px-4 pt-2 pb-4">
        <div className="grid min-w-0 flex-1 gap-1">
          <Link
            to="/venues/$venueId"
            params={{ venueId: venue.id }}
            className={`truncate text-lg font-semibold tracking-tight ${CARD_LINK}`}
          >
            {venue.name}
          </Link>
          <span className="truncate text-sm text-muted">{venue.address}</span>
        </div>
        <MiniWeek
          openingHours={venue.openingHours}
          today={today}
          delay={delay + 200}
          className="w-[7.5rem] shrink-0"
        />
      </div>
      {/* A turned-off venue with nothing left to show keeps no empty footer. */}
      {(venue.active || venue.hasGym || !!facts.working?.length) && (
        <footer className="mt-auto flex min-h-14 items-center gap-3 border-t border-[var(--tt-line)] px-4 py-2.5 text-sm">
          <CardFoot venue={venue} facts={facts} canFinish={canFinish} />
        </footer>
      )}
    </article>
  );
}

const nextStepLink = (venueId: number, step: StepKey) =>
  step === "resources"
    ? ({ to: "/venues/$venueId", params: { venueId }, search: { add: "resource" } } as const)
    : ({
        to: "/venues/$venueId",
        params: { venueId },
        search: { show: step === "hours" ? "hours" : "payment" },
      } as const);

function CardFoot({
  venue,
  facts,
  canFinish,
}: {
  venue: Venue;
  facts: ReturnType<typeof useVenueFacts>;
  canFinish: CanFinish;
}) {
  const { readiness, working } = facts;
  if (!readiness || !working) return <span className="h-7" />;
  if (readiness.missing.length === 0 || !venue.active)
    return (
      <>
        <span className="flex flex-wrap gap-1.5">
          <TypeCounts resources={working} />
          {venue.hasGym && (
            <span
              title={m.facts.gym}
              className="inline-flex h-7 animate-tt-pop items-center gap-1.5 rounded-lg bg-[color-mix(in_oklab,var(--tt-hue)_12%,var(--tt-panel))] px-2 text-xs font-semibold text-[color-mix(in_oklab,var(--tt-hue)_75%,black)] tt-hue-membership"
            >
              <Dumbbell aria-hidden size={14} />
              {m.facts.gym}
            </span>
          )}
        </span>
        {working.length > 0 && <CalendarLink venueId={venue.id} />}
      </>
    );
  const next = readiness.missing.find((step) => canFinish[step]);
  return (
    <>
      <span className="inline-flex min-w-0 items-center gap-2 tt-tone-watch">
        <ReadyRing
          done={readiness.required.length - readiness.missing.length}
          of={readiness.required.length}
        />
        <span className="truncate font-medium tt-tone-text">
          {m.ready.toGo(readiness.missing.length)}
        </span>
      </span>
      {next && (
        <Link
          {...nextStepLink(venue.id, next)}
          className="relative z-10 ms-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-accent px-3.5 text-sm font-medium text-accent-foreground shadow-[0_6px_14px_-6px_var(--accent)] outline-none transition-[background-color,scale] duration-(--tt-dur-1) hover:bg-[color-mix(in_oklab,var(--accent)_88%,black)] focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 active:scale-[0.97]"
        >
          {m.next[next]}
          <ArrowRight aria-hidden size={15} />
        </Link>
      )}
    </>
  );
}

function CalendarLink({ venueId }: { venueId: number }) {
  return (
    <Tooltip>
      <Focusable>
        <Link
          to="/calendar"
          search={{ venue: venueId }}
          aria-label={m.openCalendar}
          className="relative z-10 ms-auto grid size-9 place-items-center rounded-full text-muted outline-none tt-t1 tt-hue-booking hover:bg-[color-mix(in_oklab,var(--tt-hue)_12%,var(--tt-panel))] hover:text-[var(--tt-hue)] focus-visible:ring-2 focus-visible:ring-focus active:scale-95"
        >
          <CalendarDays aria-hidden size={18} />
        </Link>
      </Focusable>
      <Tooltip.Content placement="top">{m.calendar}</Tooltip.Content>
    </Tooltip>
  );
}
