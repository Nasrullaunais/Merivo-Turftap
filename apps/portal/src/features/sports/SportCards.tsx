import type { Resource, Venue } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";

import { OfferLink } from "../../components/OfferLink";
import { OFFER_PHOTOS } from "../../components/photos";
import { PictureCard, STRETCHED_LINK } from "../../components/PictureCard";
import { relicsFor } from "../../components/relicLook";
import { ScorePrice } from "../../components/ScorePrice";
import { bySport } from "../../components/sportLook";
import { TodayStrip } from "../../components/TodayStrip";
import { useLowestPrice } from "../../components/useLowestPrice";
import resourcesText from "../../i18n/en/resources";
import m from "../../i18n/en/sports";
import { cardArrival, gridFor } from "../../components/browseLook";

/** POR-02: one picture card per sport at a venue. Courts or tables of one sport share a card. */
export function SportCards({ venue, resources }: { venue: Venue; resources: Resource[] }) {
  const sports = bySport(resources);
  return (
    <ul className={gridFor(sports.length)}>
      {sports.map((sport, index) => (
        <li key={sport.type} className="tt-arrive" style={cardArrival(index)}>
          <SportCard
            venue={venue}
            type={sport.type}
            resources={sport.resources}
            wide={sports.length === 1}
          />
        </li>
      ))}
    </ul>
  );
}

type CardProps = { venue: Venue; type: Resource["type"]; resources: Resource[]; wide: boolean };

function SportCard({ venue, type, resources, wide }: CardProps) {
  const lowest = useLowestPrice(resources);
  return (
    <PictureCard
      photoOf={{ resourceId: resources[0]!.id }}
      stock={OFFER_PHOTOS[type][0]}
      alt={resourcesText.photoAlt(m.names[type])}
      relic={relicsFor([type], 1)[0]}
      corner={<span className="tt-glass-chip">{m.count(type, resources.length)}</span>}
      className={wide ? "min-h-[27rem] sm:min-h-[22rem]" : "h-full min-h-[27rem]"}
      wide={wide}
      aside={<TodayStrip resources={resources} venue={venue} />}
      title={
        <OfferLink
          venueId={venue.id}
          offer={type}
          resourceIds={resources.map((resource) => resource.id)}
          gymOnly={false}
          className={STRETCHED_LINK}
        >
          {m.names[type]}
        </OfferLink>
      }
    >
      <div className="min-h-9">
        {lowest && (
          <ScorePrice
            lead={m.from}
            amount={formatMoney(lowest.price)}
            per={resourcesText.perShort(lowest.slotMinutes)}
          />
        )}
      </div>
    </PictureCard>
  );
}
