import { Link } from "@tanstack/react-router";
import type { Resource } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";
import { Clock, LayoutGrid, PowerOff } from "lucide-react";

import { AddCard, CARD_LINK, CardCell, CardGrid } from "../../components/CardGrid";
import { useGlide } from "../../components/useGlide";
import { EmptyLine, Section } from "../../components/Section";
import { SkeletonCards } from "../../components/SkeletonRows";
import { StatePill } from "../../components/StatePill";
import { REDUCED_MOTION, useMediaQuery } from "../../components/useMediaQuery";
import { usePresence } from "../../components/usePresence";
import m from "../../i18n/en/resources";
import { TYPE_ICONS } from "../../components/resourceLook";
import { TurnOffResource } from "./TurnOffResource";
import { useResources } from "./useResources";

const CARD_MIN = "14rem";
/** Resource cards sit inside a 20px section, so their corners are a little tighter. */
const RESOURCE_CORNER = 18;

type Props = { venueId: number; canTurnOff: boolean; onAdd?: () => void };

export function ResourceList({ venueId, canTurnOff, onAdd }: Props) {
  const { data: resources, isPending } = useResources(venueId);
  // The same count as the venue header's tile: turned-off ones stay listed, greyed, but don't count.
  const working = resources?.filter((resource) => resource.active).length;

  return (
    <Section lively hue="place" icon={LayoutGrid} title={m.title} count={working}>
      <div className="p-4">
        {isPending && <SkeletonCards label={m.loading} cards={2} min={CARD_MIN} />}
        {resources?.length === 0 && !onAdd && <EmptyLine>{m.none}</EmptyLine>}
        {resources && (resources.length > 0 || onAdd) && (
          <ResourceCards resources={resources} canTurnOff={canTurnOff} onAdd={onAdd} />
        )}
      </div>
    </Section>
  );
}

/** Its tile travels into the resource page's header when the card opens it. */
function TypeTile({ resource }: { resource: Resource }) {
  const Icon = TYPE_ICONS[resource.type];
  return (
    <span
      className="size-11 rounded-xl tt-tile-solid tt-hue-place transition-transform duration-(--tt-dur-2) group-hover:scale-105 group-hover:-rotate-3"
      style={{ viewTransitionName: `resource-${resource.id}` }}
    >
      <Icon aria-hidden size={21} />
    </span>
  );
}

function ResourceCards({
  resources,
  canTurnOff,
  onAdd,
}: {
  resources: Resource[];
  canTurnOff: boolean;
  onAdd?: () => void;
}) {
  const shown = usePresence(resources, (resource) => resource.id);
  const isCalm = useMediaQuery(REDUCED_MOTION);
  const glide = useGlide<HTMLDivElement>();
  return (
    <div ref={glide}>
      <CardGrid label={m.title} min={CARD_MIN}>
        {shown.map((present, index) => {
          const resource = present.item;
          return (
            <CardCell
              key={present.key}
              glide={present.key}
              corner={RESOURCE_CORNER}
              present={present}
              index={index}
            >
              <article
                className={`group relative flex w-full flex-col gap-3 rounded-[18px] tt-card p-4 ${resource.active ? "" : "opacity-70"}`}
              >
                <div className="flex items-start gap-3">
                  <TypeTile resource={resource} />
                  <div className="grid min-w-0 flex-1">
                    <Link
                      to="/resources/$resourceId"
                      params={{ resourceId: resource.id }}
                      viewTransition={!isCalm}
                      className={`truncate font-semibold ${CARD_LINK}`}
                    >
                      {resource.name}
                    </Link>
                    <span className="truncate text-sm text-muted">{m.types[resource.type]}</span>
                  </div>
                  {resource.active
                    ? canTurnOff && (
                        <span className="relative z-10 -me-1.5 -mt-1">
                          <TurnOffResource resource={resource} />
                        </span>
                      )
                    : null}
                </div>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--tt-line)] pt-3 text-sm">
                  {resource.active ? (
                    <span className="inline-flex items-center gap-1.5 text-muted tabular-nums">
                      <Clock aria-hidden size={14} />
                      {m.slotLength(resource.slotMinutes)}
                    </span>
                  ) : (
                    <StatePill tone="off" icon={PowerOff} label={m.turnedOff} />
                  )}
                  <span className="text-base font-semibold tabular-nums tt-hue-money text-[color-mix(in_oklab,var(--tt-hue)_80%,black)]">
                    {formatMoney(resource.price)}
                  </span>
                </div>
              </article>
            </CardCell>
          );
        })}
        {onAdd && <AddCard label={m.addTitle} onPress={onAdd} />}
      </CardGrid>
    </div>
  );
}
