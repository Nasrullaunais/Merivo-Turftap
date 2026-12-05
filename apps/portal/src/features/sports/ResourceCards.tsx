import { Link } from "@tanstack/react-router";
import type { Resource, Venue } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";

import { cardArrival, gridFor } from "../../components/browseLook";
import { OFFER_PHOTOS } from "../../components/photos";
import { PictureCard, STRETCHED_LINK } from "../../components/PictureCard";
import { relicsFor, type RelicKind } from "../../components/relicLook";
import { ScorePrice } from "../../components/ScorePrice";
import { TodayStrip } from "../../components/TodayStrip";
import { useLowestPrice } from "../../components/useLowestPrice";
import resourcesText from "../../i18n/en/resources";
import m from "../../i18n/en/sports";

/** The courts or tables of one sport, each with the rest of its day. A tap opens its times. */
export function ResourceCards({ venue, resources }: { venue: Venue; resources: Resource[] }) {
  const relics = relicsFor([resources[0]!.type], resources.length);
  return (
    <ul className={gridFor(resources.length)}>
      {resources.map((resource, index) => (
        <li key={resource.id} className="tt-arrive" style={cardArrival(index)}>
          <ResourceCard
            venue={venue}
            resource={resource}
            stock={OFFER_PHOTOS[resource.type][(index + 1) % 2]!}
            relic={relics[index]!}
          />
        </li>
      ))}
    </ul>
  );
}

type CardProps = {
  venue: Venue;
  resource: Resource;
  stock: string;
  relic: RelicKind;
};

function ResourceCard({ venue, resource, stock, relic }: CardProps) {
  const lowest = useLowestPrice([resource]);
  return (
    <PictureCard
      photoOf={{ resourceId: resource.id }}
      stock={stock}
      alt={resourcesText.photoAlt(resource.name)}
      relic={relic}
      className="h-full min-h-[24rem]"
      aside={<TodayStrip resources={[resource]} venue={venue} />}
      title={
        <Link
          to="/resources/$resourceId"
          params={{ resourceId: resource.id }}
          className={STRETCHED_LINK}
        >
          {resource.name}
        </Link>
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
