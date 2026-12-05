import type { Resource, Venue } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";

import { BackLink } from "../../components/BackLink";
import { FreeTodayPill } from "../../components/FreeTodayPill";
import { PageBand } from "../../components/PageBand";
import { ScorePrice } from "../../components/ScorePrice";
import { useLowestPrice } from "../../components/useLowestPrice";
import resourcesText from "../../i18n/en/resources";
import m from "../../i18n/en/sports";

type Props = { venue: Venue; type: Resource["type"]; resources: Resource[] };

/** The top of a sport's page: its name, its lowest price and what is free today. */
export function SportBand({ venue, type, resources }: Props) {
  const lowest = useLowestPrice(resources);
  return (
    <PageBand
      photoOf={{ resourceId: resources[0]!.id }}
      offers={[type]}
      alt={resourcesText.photoAlt(m.names[type])}
      top={
        <BackLink to="/venues/$venueId" params={{ venueId: venue.id }} label={venue.name} onBand />
      }
      title={<span className="uppercase">{m.names[type]}</span>}
    >
      <div className="flex min-h-12 w-full flex-wrap items-end gap-x-5 gap-y-3">
        {lowest && (
          <ScorePrice
            lead={m.from}
            amount={formatMoney(lowest.price)}
            per={resourcesText.per(lowest.slotMinutes)}
            big
          />
        )}
        <FreeTodayPill resources={resources} venue={venue} />
      </div>
    </PageBand>
  );
}
