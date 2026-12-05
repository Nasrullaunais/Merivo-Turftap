import { Skeleton } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import type { Resource, Venue } from "@turftap/contract/client";
import {
  listBlockedTimesOptions,
  listPhotosOptions,
  listPriceRulesOptions,
} from "@turftap/contract/client/react-query";
import { formatMoney } from "@turftap/ui";
import { Ban, CalendarDays, Clock, Images, PowerOff, Repeat, Tag } from "lucide-react";
import { useState } from "react";

import { BackLink } from "../../components/BackLink";
import { FactTile } from "../../components/FactTile";
import { type Hue, sweepIndex } from "../../components/look";
import { TYPE_ICONS } from "../../components/resourceLook";
import { SkeletonLine } from "../../components/SkeletonRows";
import { SmoothHeight } from "../../components/SmoothHeight";
import { StatePill } from "../../components/StatePill";
import { TrackPills } from "../../components/Pills";
import { VenueScene } from "../../components/VenueScene";
import blockedText from "../../i18n/en/blockedTimes";
import m from "../../i18n/en/resources";
import { useResourceVenue } from "../../lib/resources/useResourceVenue";
import { useNow } from "../../lib/time/useNow";
import { LongestOnlinePill } from "./LongestOnlinePill";
import { useResources } from "./useResources";

/** The parts of a resource page the header's tiles lead to. */
export type ResourcePart = "prices" | "blockedTimes" | "photos";

const LIST_SIZE = 100;

type Props = {
  resourceId: number;
  /** A tile was pressed: bring that part into view. */
  onGo: (part: ResourcePart) => void;
  onBlock?: () => void;
  /** May change the resource's settings, such as its Longest online booking. */
  canChange?: boolean;
};

const BUTTON =
  "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-medium outline-none transition-[background-color,scale,box-shadow] duration-(--tt-dur-1) focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 active:scale-[0.97]";
const SOLID = `${BUTTON} bg-accent text-accent-foreground shadow-[0_6px_14px_-6px_var(--accent)] hover:bg-[color-mix(in_oklab,var(--accent)_88%,black)]`;
const SOFT = `${BUTTON} bg-[var(--tt-field)] text-foreground hover:bg-[var(--tt-hover)]`;

/** The top of a resource's page: what it is, its neighbours at the venue, and each part at a glance. */
export function ResourceHero({ resourceId, onGo, onBlock, canChange = false }: Props) {
  const { resource, venue } = useResourceVenue(resourceId);
  const Icon = resource ? TYPE_ICONS[resource.type] : undefined;
  return (
    <section
      aria-label={resource?.name ?? m.loadingOne}
      className="@container relative isolate overflow-hidden tt-surface tt-glow tt-hue-place"
    >
      <SmoothHeight>{resource && <Siblings resource={resource} />}</SmoothHeight>
      <div className="grid grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)] gap-x-4 gap-y-5 p-5 @md:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] @2xl:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] @2xl:gap-x-5 @2xl:p-6 @5xl:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_auto]">
        <Picture resource={resource} />
        <div className="grid min-w-0 content-center gap-3">
          {resource && Icon ? (
            <span className="inline-flex animate-tt-rise items-center gap-2 text-sm font-medium text-[color-mix(in_oklab,var(--tt-hue)_80%,black)]">
              <span
                className="size-7 rounded-[9px]! tt-tile-solid"
                style={{ viewTransitionName: `resource-${resource.id}` }}
              >
                <Icon aria-hidden size={15} />
              </span>
              {m.types[resource.type]}
            </span>
          ) : (
            <SkeletonLine label={m.loadingOne} className="h-7 w-36" />
          )}
          {resource ? (
            <h2 className="animate-tt-rise text-2xl leading-tight font-semibold tracking-tight text-balance @md:text-3xl @2xl:text-4xl">
              {resource.name}
            </h2>
          ) : (
            <SkeletonLine label={m.loadingOne} className="h-10 w-56" />
          )}
          <div className="flex min-h-7 flex-wrap items-center gap-2">
            {resource && (
              <>
                {!resource.active && (
                  <StatePill
                    tone="off"
                    icon={PowerOff}
                    label={m.turnedOff}
                    className="h-7 animate-tt-pop px-3 text-[0.8rem]"
                  />
                )}
                <span className="tt-pill h-7 animate-tt-pop px-3 text-[0.8rem] tt-tone-off">
                  <Clock aria-hidden size={14} />
                  {m.slotLength(resource.slotMinutes)}
                </span>
                <span className="tt-pill h-7 animate-tt-pop px-3 text-[0.8rem] tt-tone-off [animation-delay:60ms]">
                  <Repeat aria-hidden size={14} />
                  {m.startsEvery(resource.startIntervalMinutes)}
                </span>
                <LongestOnlinePill resource={resource} canChange={canChange} />
              </>
            )}
          </div>
        </div>
        <div className="col-span-2 flex flex-wrap items-start gap-2 @5xl:col-span-1 @5xl:flex-col @5xl:items-stretch">
          {resource && (
            <Link
              to="/calendar"
              search={{ venue: resource.venueId }}
              className={`${resource.active ? SOLID : SOFT} animate-tt-pop`}
            >
              <CalendarDays aria-hidden size={16} />
              {m.hero.openCalendar}
            </Link>
          )}
          {resource && onBlock && (
            <button
              type="button"
              onClick={onBlock}
              className={`${SOFT} animate-tt-pop [animation-delay:60ms]`}
            >
              <Ban aria-hidden size={16} />
              {m.hero.block}
            </button>
          )}
        </div>
      </div>
      <Facts resource={resource} venue={venue} onGo={onGo} />
    </section>
  );
}

/** The other resources of the venue as pills, so moving between courts is one press. */
function Siblings({ resource }: { resource: Resource }) {
  const { data: resources } = useResources(resource.venueId);
  const navigate = useNavigate();
  const shown = resources?.filter((one) => one.active || one.id === resource.id) ?? [];
  if (shown.length < 2) return null;
  return (
    <div className="animate-tt-fade px-5 pt-4 @2xl:px-6">
      <TrackPills
        name="resource"
        label={m.hero.siblings}
        value={String(resource.id)}
        onChange={(id) =>
          void navigate({ to: "/resources/$resourceId", params: { resourceId: Number(id) } })
        }
        choices={shown.map((one) => ({
          value: String(one.id),
          label: one.name,
          icon: TYPE_ICONS[one.type],
        }))}
      />
    </div>
  );
}

function Picture({ resource }: { resource: Resource | undefined }) {
  const { data: cover, isPending } = useQuery({
    ...listPhotosOptions({ query: { resourceId: resource?.id, size: LIST_SIZE } }),
    enabled: resource !== undefined,
    select: (reply) => reply.data.content[0],
  });
  return (
    <div className="relative aspect-square self-center overflow-hidden rounded-2xl border border-[var(--tt-line)] bg-[color-mix(in_oklab,var(--tt-hue)_6%,var(--tt-panel))] @md:aspect-[4/3] @2xl:aspect-[16/11]">
      {cover ? (
        <img
          src={cover.url}
          alt=""
          className="absolute inset-0 size-full animate-tt-fade object-cover"
        />
      ) : resource && !isPending ? (
        <VenueScene
          types={[resource.type]}
          hasGym={false}
          className="absolute inset-0 m-auto h-[80%] w-[86%] opacity-70"
        />
      ) : (
        <Skeleton className="absolute inset-0 rounded-none" />
      )}
    </div>
  );
}

type Tile = { part: ResourcePart; hue: Hue; icon: typeof Tag; label: string; value: string };

function Facts({
  resource,
  venue,
  onGo,
}: {
  resource: Resource | undefined;
  venue: Venue | undefined;
  onGo: Props["onGo"];
}) {
  const [from] = useState(() => new Date().toISOString());
  const now = useNow();
  const id = resource?.id;
  const enabled = id !== undefined;
  const rules = useQuery({
    ...listPriceRulesOptions({ query: { resourceId: id, size: LIST_SIZE } }),
    enabled,
    select: (reply) => reply.data.content,
  });
  const blocks = useQuery({
    ...listBlockedTimesOptions({ query: { resourceId: id, from, size: LIST_SIZE } }),
    enabled,
    select: (reply) => reply.data.content,
  });
  const photos = useQuery({
    ...listPhotosOptions({ query: { resourceId: id, size: LIST_SIZE } }),
    enabled,
    select: (reply) => reply.data.content.length,
  });
  if (!resource || !venue || !rules.data || !blocks.data || photos.data === undefined)
    return (
      <div className="grid grid-cols-3 gap-2 border-t border-[var(--tt-line)] p-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-16 rounded-2xl @xl:h-[4.5rem]" />
        ))}
      </div>
    );

  const amounts = [resource.price.amount, ...rules.data.map((rule) => rule.price.amount)];
  const [low, high] = [Math.min(...amounts), Math.max(...amounts)];
  const money = (amount: number) => formatMoney({ amount, currency: resource.price.currency });
  const next = blocks.data[0];
  const nextValue = !next
    ? m.hero.nothingBlocked
    : Date.parse(next.startsAt) <= now.getTime()
      ? m.hero.blockedNow
      : m.hero.nextBlock(
          blockedText.shortDate(blockedText.startDate(next.startsAt, venue.timeZone)),
        );
  const tiles: Tile[] = [
    {
      part: "prices",
      hue: "money",
      icon: Tag,
      label: m.hero.prices,
      value: low === high ? money(low) : m.hero.priceRange(resource.price.currency, low, high),
    },
    {
      part: "blockedTimes",
      hue: "plain",
      icon: Ban,
      label: m.hero.blockedTimes,
      value: nextValue,
    },
    {
      part: "photos",
      hue: "place",
      icon: Images,
      label: m.hero.photos,
      value: photos.data ? m.hero.photosCount(photos.data) : m.hero.noneYet,
    },
  ];
  return (
    <ul
      aria-label={m.hero.facts}
      className="grid grid-cols-1 gap-2 border-t border-[var(--tt-line)] bg-[var(--tt-panel)]/60 p-3 tt-sweep @md:grid-cols-3"
    >
      {tiles.map((tile, index) => (
        <li key={tile.part} style={sweepIndex(index)} className="flex">
          <FactTile
            hue={tile.hue}
            icon={tile.icon}
            label={tile.label}
            value={tile.value}
            onPress={() => onGo(tile.part)}
          />
        </li>
      ))}
    </ul>
  );
}

/** The top row's title: the venue the resource belongs to. */
export function ResourceVenueName({ resourceId }: { resourceId: number }) {
  const { venue } = useResourceVenue(resourceId);
  return venue?.name ?? <SkeletonLine label={m.loadingOne} className="h-5 w-40" />;
}

export function ResourceBackLink({ resourceId }: { resourceId: number }) {
  const { resource } = useResourceVenue(resourceId);
  if (!resource) return null;
  return (
    <BackLink to="/venues/$venueId" params={{ venueId: resource.venueId }} label={m.backToVenue} />
  );
}
