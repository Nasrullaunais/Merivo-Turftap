import type { Venue } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";

import { headingArrival, cardArrival } from "../../components/browseLook";
import { OfferLink } from "../../components/OfferLink";
import { OFFER_PHOTOS } from "../../components/photos";
import { PictureCard, STRETCHED_LINK } from "../../components/PictureCard";
import { ScorePrice } from "../../components/ScorePrice";
import sports from "../../i18n/en/sports";
import { usePlans } from "./usePlans";

/** After the sports' heading and cards, so the gym lands last. */
const GYM_AFTER_MS = 260;

/** MEM-02: the gym's card on its venue's page, leading to the gym's own page with its plans. */
export function GymCard({ venue }: { venue: Venue }) {
  const { data: plans } = usePlans(venue.id, venue.hasGym);
  if (!venue.hasGym || plans?.length === 0) return null;
  const cheapest = plans?.toSorted((a, b) => a.price.amount - b.price.amount)[0];
  return (
    <section aria-labelledby="gym-title" className="grid gap-6">
      <h2
        id="gym-title"
        className="tt-browse-heading tt-arrive"
        style={headingArrival(GYM_AFTER_MS)}
      >
        {sports.gymTitle}
      </h2>
      <div className="tt-arrive" style={cardArrival(0, GYM_AFTER_MS)}>
        <PictureCard
          stock={OFFER_PHOTOS.GYM[0]}
          alt=""
          relic="kettlebell"
          className="min-h-[20rem] sm:min-h-[22rem]"
          title={
            <OfferLink
              venueId={venue.id}
              offer="GYM"
              resourceIds={[]}
              gymOnly={false}
              className={STRETCHED_LINK}
            >
              {sports.names.GYM}
            </OfferLink>
          }
        >
          <div className="flex min-h-9 flex-wrap items-end justify-between gap-3">
            {cheapest && <ScorePrice lead={sports.from} amount={formatMoney(cheapest.price)} />}
            {plans && (
              <ul className="flex flex-wrap gap-2">
                {plans.map((plan) => (
                  <li key={plan.id} className="tt-glass-chip">
                    {plan.name}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </PictureCard>
      </div>
    </section>
  );
}
