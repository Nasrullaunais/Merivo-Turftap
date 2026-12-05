import type { Resource, Venue } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";

import { BackLink } from "../../components/BackLink";
import { FreeTodayPill } from "../../components/FreeTodayPill";
import { PageBand } from "../../components/PageBand";
import { ScorePrice } from "../../components/ScorePrice";
import m from "../../i18n/en/resources";
import { usePriceRange } from "./usePriceRange";

/** The top of a court's or table's page: its name, its price range and what is free today. */
export function ResourceBand({ resource, venue }: { resource: Resource; venue: Venue }) {
  return (
    <PageBand
      photoOf={{ resourceId: resource.id }}
      offers={[resource.type]}
      alternate
      alt={m.photoAlt(resource.name)}
      top={
        <BackLink to="/venues/$venueId" params={{ venueId: venue.id }} label={venue.name} onBand />
      }
      title={<span className="uppercase">{resource.name}</span>}
    >
      <span className="sr-only">{m.types[resource.type]}, </span>
      <div className="flex min-h-12 w-full flex-wrap items-end gap-x-5 gap-y-3">
        <Price resource={resource} />
        <FreeTodayPill resources={[resource]} venue={venue} />
      </div>
    </PageBand>
  );
}

/** "LKR 4,500 – LKR 6,000 per hour", or one price when no Price Rule changes it. */
function Price({ resource }: { resource: Resource }) {
  const { data: range } = usePriceRange(resource);
  if (!range) return null;
  const { lowest, highest } = range;
  return (
    <ScorePrice
      amount={
        lowest.amount === highest.amount
          ? formatMoney(lowest)
          : m.priceRange(formatMoney(lowest), formatMoney(highest))
      }
      per={m.per(resource.slotMinutes)}
      big
    />
  );
}
