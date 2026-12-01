import { Button, Skeleton } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import { FULL_AMOUNT_PERCENT } from "@turftap/contract";
import type { Venue } from "@turftap/contract/client";
import { weekdayOf } from "@turftap/ui";
import {
  ArrowRight,
  CalendarDays,
  CalendarOff,
  CircleCheck,
  Clock,
  DoorOpen,
  Dumbbell,
  Images,
  LayoutGrid,
  type LucideIcon,
  MapPin,
  Pencil,
  Phone,
  PowerOff,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";

import { HUE_CLASS, type Hue, sweepIndex } from "../../components/look";
import { SkeletonLine } from "../../components/SkeletonRows";
import { StatePill } from "../../components/StatePill";
import { countByType } from "../../components/resourceLook";
import closedText from "../../i18n/en/closedDates";
import resourceText from "../../i18n/en/resources";
import m from "../../i18n/en/venues";
import { useVenueToday } from "../../lib/time/useVenueToday";
import { MiniWeek } from "./MiniWeek";
import { OpenPill } from "./OpenPill";
import { ReadyRing } from "./ReadyRing";
import { useVenueFacts } from "./useVenueFacts";
import { useVenue } from "./useVenue";
import { hoursGroups, type StepKey } from "./venueModel";
import { VenueScene } from "./VenueScene";

/** The parts of a venue page the hero's tiles lead to. */
export type VenuePart = "resources" | "hours" | "payment" | "photos" | "closedDates" | "gym";

type Props = {
  venueId: number;
  /** A tile was pressed: bring that part into view, and open it when it still needs setting up. */
  onGo: (part: VenuePart, needsSetUp: boolean) => void;
  onEdit?: () => void;
  /** The steps toward bookings this person may take: the next one becomes the main button. */
  canFinish: Partial<Record<StepKey, boolean>>;
};

const BUTTON =
  "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium outline-none transition-[background-color,scale,box-shadow] duration-(--tt-dur-1) focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 active:scale-[0.97]";
const SOLID = `${BUTTON} bg-accent text-accent-foreground shadow-[0_6px_14px_-6px_var(--accent)] hover:bg-[color-mix(in_oklab,var(--accent)_88%,black)]`;
const SOFT = `${BUTTON} bg-[var(--tt-field)] text-foreground hover:bg-[var(--tt-hover)]`;

/** The top of a venue's page: what it looks like, whether it's open now, and each part at a glance. */
export function VenueHero({ venueId, onGo, onEdit, canFinish }: Props) {
  const { data: venue } = useVenue(venueId);
  const facts = useVenueFacts(venue);
  const { readiness } = facts;
  const next = venue?.active ? readiness?.missing.find((step) => canFinish[step]) : undefined;

  return (
    <section
      aria-label={venue?.name ?? m.loadingOne}
      className="@container relative isolate overflow-hidden tt-surface tt-glow tt-hue-place"
    >
      <div className="grid gap-5 p-5 @2xl:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] @2xl:p-6 @5xl:grid-cols-[minmax(0,18rem)_minmax(0,1fr)_auto]">
        <Picture venue={venue} facts={facts} />
        <div className="grid min-w-0 content-center gap-3">
          {venue ? (
            <h2 className="animate-tt-rise text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
              {venue.name}
            </h2>
          ) : (
            <SkeletonLine label={m.loadingOne} className="h-10 w-64" />
          )}
          {venue ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted">
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <MapPin aria-hidden size={15} className="shrink-0" />
                {venue.address}
              </span>
              <a
                href={`tel:${venue.phone}`}
                aria-label={m.call(venue.phone)}
                className="inline-flex items-center gap-1.5 rounded-md tabular-nums outline-none tt-t1 hover:text-accent focus-visible:ring-2 focus-visible:ring-focus"
              >
                <Phone aria-hidden size={15} />
                {venue.phone}
              </a>
            </div>
          ) : (
            <SkeletonLine label={m.loadingOne} className="h-4 w-72" />
          )}
          <div className="flex min-h-7 flex-wrap items-center gap-2">
            {venue && !venue.active && (
              <StatePill
                tone="off"
                icon={PowerOff}
                label={m.ready.turnedOff}
                className="h-7 animate-tt-pop px-3 text-[0.8rem]"
              />
            )}
            {venue?.active && facts.open && <OpenPill state={facts.open} />}
            {venue?.active &&
              readiness &&
              (readiness.missing.length === 0 ? (
                <span className="tt-pill h-7 animate-tt-pop px-3 text-[0.8rem] tt-tone-good">
                  <CircleCheck aria-hidden size={14} />
                  {facts.working?.length ? m.ready.ready : m.ready.readyGym}
                </span>
              ) : (
                <span className="tt-pill h-7 animate-tt-pop gap-2 ps-1.5 pe-3 text-[0.8rem] tt-tone-watch">
                  <ReadyRing
                    done={readiness.required.length - readiness.missing.length}
                    of={readiness.required.length}
                    size={18}
                  />
                  {m.ready.stepsLeft(readiness.missing.length)}
                </span>
              ))}
          </div>
        </div>
        <div className="flex flex-wrap items-start gap-2 @2xl:col-span-2 @5xl:col-span-1 @5xl:flex-col @5xl:items-stretch">
          {next && (
            <button
              type="button"
              onClick={() => onGo(next, true)}
              className={`${SOLID} animate-tt-pop cursor-pointer justify-center`}
            >
              {m.next[next]}
              <ArrowRight aria-hidden size={16} />
            </button>
          )}
          {venue && facts.working && (
            <WorkLink venue={venue} hasResources={facts.working.length > 0} isMain={!next} />
          )}
          {venue && onEdit && (
            <Button variant="secondary" onPress={onEdit} className="h-10 rounded-full @5xl:w-full">
              <Pencil aria-hidden size={15} />
              {m.edit.label}
            </Button>
          )}
        </div>
      </div>
      <Facts venue={venue} facts={facts} onGo={onGo} />
    </section>
  );
}

/** Where the venue's daily work happens: the calendar, or check-ins for a gym with nothing to book. */
function WorkLink({
  venue,
  hasResources,
  isMain,
}: {
  venue: Venue;
  hasResources: boolean;
  isMain: boolean;
}) {
  const look = `${isMain && venue.active ? SOLID : SOFT} justify-center animate-tt-pop`;
  if (hasResources)
    return (
      <Link to="/calendar" search={{ venue: venue.id }} className={look}>
        <CalendarDays aria-hidden size={16} />
        {m.openCalendar}
      </Link>
    );
  if (!venue.hasGym) return null;
  return (
    <Link to="/check-ins" className={look}>
      <DoorOpen aria-hidden size={16} />
      {m.openCheckIns}
    </Link>
  );
}

type Facts = ReturnType<typeof useVenueFacts>;

function Picture({ venue, facts }: { venue: Venue | undefined; facts: Facts }) {
  return (
    <div className="relative aspect-[16/7] overflow-hidden @2xl:aspect-[16/10] rounded-2xl border border-[var(--tt-line)] bg-[color-mix(in_oklab,var(--tt-hue)_6%,var(--tt-panel))]">
      {facts.cover ? (
        <img
          src={facts.cover.url}
          alt=""
          className="absolute inset-0 size-full animate-tt-fade object-cover"
        />
      ) : venue && facts.working && facts.photoCount !== undefined ? (
        <VenueScene
          types={countByType(facts.working).map(([type]) => type)}
          hasGym={venue.hasGym}
          className="absolute inset-0 m-auto h-[80%] opacity-70"
        />
      ) : (
        <Skeleton className="absolute inset-0 rounded-none" />
      )}
    </div>
  );
}

type Tile = {
  part: VenuePart;
  hue: Hue;
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  needsSetUp?: boolean;
};

function Facts({
  venue,
  facts,
  onGo,
}: {
  venue: Venue | undefined;
  facts: Facts;
  onGo: Props["onGo"];
}) {
  const todayDate = useVenueToday(venue?.timeZone);
  const today = todayDate ? weekdayOf(todayDate) : undefined;
  if (!venue || !facts.readiness || !facts.working || !facts.closedDates)
    return (
      <div className="grid grid-cols-2 gap-2 border-t border-[var(--tt-line)] p-3 @xl:grid-cols-3 @6xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-16 rounded-2xl @xl:h-[4.5rem]" />
        ))}
      </div>
    );
  const { working, closedDates } = facts;
  // A turned-off venue is kept for its past bookings, so it asks for nothing.
  const readiness = venue.active ? facts.readiness : { ...facts.readiness, missing: [] };
  const groups = hoursGroups(venue.openingHours);
  const nextClosed = closedDates[0];
  const tiles: Tile[] = [
    {
      part: "resources",
      hue: "place",
      icon: LayoutGrid,
      label: m.facts.resources,
      value: readiness.resources ? resourceText.count(working.length) : m.facts.noneYet,
      needsSetUp: readiness.missing.includes("resources"),
    },
    {
      part: "hours",
      hue: "plain",
      icon: Clock,
      label: m.facts.hours,
      value: readiness.hours ? (
        <MiniWeek openingHours={venue.openingHours} today={today} compact className="w-24" />
      ) : (
        m.facts.notSet
      ),
      needsSetUp: readiness.missing.includes("hours"),
    },
    {
      part: "payment",
      hue: "money",
      icon: Wallet,
      label: m.facts.payment,
      value: venue.payAtVenue
        ? m.facts.atVenue
        : !venue.bankAccount
          ? m.facts.notSet
          : venue.advancePercent === FULL_AMOUNT_PERCENT
            ? m.facts.bankFull
            : m.facts.bankAdvance(venue.advancePercent),
      needsSetUp: readiness.missing.includes("payment"),
    },
    {
      part: "photos",
      hue: "place",
      icon: Images,
      label: m.facts.photos,
      value: facts.photoCount ? m.facts.photosCount(facts.photoCount) : m.facts.noneYet,
    },
    {
      part: "closedDates",
      hue: "plain",
      icon: CalendarOff,
      label: m.facts.closedDates,
      value: nextClosed ? closedText.shortDay(nextClosed.date) : m.facts.noneComing,
    },
    {
      part: "gym",
      hue: "membership",
      icon: Dumbbell,
      label: m.facts.gym,
      value: venue.hasGym ? m.facts.hasGym : m.facts.noGym,
    },
  ];
  // Hours read best as the little week; screen readers hear them as words.
  const hoursWords = groups
    .map((group) => `${m.dayRange(group.from, group.to)} ${m.hoursSpan(group.opens, group.closes)}`)
    .join(", ");

  return (
    <ul
      aria-label={m.facts.label}
      className="grid grid-cols-2 gap-2 border-t border-[var(--tt-line)] bg-[var(--tt-panel)]/60 p-3 tt-sweep @xl:grid-cols-3 @6xl:grid-cols-6"
    >
      {tiles.map((tile, index) => (
        <li key={tile.part} style={sweepIndex(index)} className="flex">
          <FactTile
            tile={tile}
            words={tile.part === "hours" && readiness.hours ? hoursWords : undefined}
            onPress={() => onGo(tile.part, !!tile.needsSetUp)}
          />
        </li>
      ))}
    </ul>
  );
}

function FactTile({ tile, words, onPress }: { tile: Tile; words?: string; onPress: () => void }) {
  const Icon = tile.icon;
  return (
    <button
      type="button"
      onClick={onPress}
      className={`group relative flex min-h-16 w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-2xl border p-2.5 text-start @xl:min-h-[4.5rem] @xl:gap-3 @xl:p-3 outline-none transition-[translate,box-shadow,background-color,border-color] duration-(--tt-dur-2) ease-(--tt-ease) hover:-translate-y-0.5 hover:shadow-[var(--tt-shadow-raised)] focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.98] ${HUE_CLASS[tile.hue]} ${
        tile.needsSetUp
          ? "tt-tone-watch border-[color-mix(in_oklab,var(--tt-tone)_45%,transparent)] bg-[color-mix(in_oklab,var(--tt-tone)_8%,var(--tt-panel))]"
          : "border-[var(--tt-line)] bg-[var(--tt-panel)] hover:border-[var(--tt-line-strong)]"
      }`}
    >
      <span className="size-9 tt-tile-solid transition-transform duration-(--tt-dur-2) group-hover:scale-105 group-hover:-rotate-3 @xl:size-10">
        <Icon aria-hidden size={18} />
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate text-xs text-muted">{tile.label}</span>
        <span
          className={`truncate text-sm leading-snug font-semibold ${tile.needsSetUp ? "tt-tone-text" : ""}`}
        >
          {words && <span className="sr-only">{words}</span>}
          <span aria-hidden={!!words || undefined}>{tile.value}</span>
        </span>
      </span>
      {tile.needsSetUp && (
        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold tt-tone-text">
          <span className="sr-only">{m.facts.setUp}</span>
          <ArrowRight
            aria-hidden
            size={14}
            className="transition-transform duration-(--tt-dur-2) group-hover:translate-x-0.5"
          />
        </span>
      )}
    </button>
  );
}
