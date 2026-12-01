import { Link } from "@tanstack/react-router";
import type { Resource } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";

import { OfferLink } from "../../components/OfferLink";
import { OFFER_PHOTOS } from "../../components/photos";
import { PhotoFill } from "../../components/PhotoFill";
import { Relic } from "../../components/Relic";
import { relicsFor } from "../../components/relicLook";
import { offerSlug } from "../../components/sportLook";
import { useLowestPrice } from "../../components/useLowestPrice";
import m from "../../i18n/en/home";
import resources from "../../i18n/en/resources";
import sports from "../../i18n/en/sports";
import type { OfferSummary } from "./useBrowse";
import { useLowestPlan } from "./useLowestPlan";

const TILE_LINK =
  "outline-none after:absolute after:inset-0 after:rounded-[1.75rem] after:content-[''] focus-visible:after:ring-4 focus-visible:after:ring-volt focus-visible:after:ring-inset";

/** One big picture per sport and the gym: the first choice a customer makes. */
export function SportTiles({ offers, all }: { offers: OfferSummary[]; all: Resource[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {offers.map((summary, index) => (
        <li
          key={summary.offer}
          className="tt-reveal relative"
          style={{ animationDelay: `${index * 60}ms` }}
        >
          <SportTile summary={summary} all={all} />
        </li>
      ))}
    </ul>
  );
}

function SportTile({ summary, all }: { summary: OfferSummary; all: Resource[] }) {
  const { offer, venues, resources: here } = summary;
  const sportPrice = useLowestPrice(here);
  const planPrice = useLowestPlan(offer === "GYM");
  const price =
    offer === "GYM"
      ? planPrice.data && m.gym.from(formatMoney(planPrice.data))
      : sportPrice &&
        `${m.sports.from} ${formatMoney(sportPrice.price)} ${resources.perShort(sportPrice.slotMinutes)}`;
  const [only] = venues;
  const name = sports.names[offer];

  return (
    <article className="group relative isolate flex aspect-[3/4] flex-col justify-end overflow-visible rounded-[1.75rem] text-white shadow-[var(--tt-shadow-card)] transition-[translate,box-shadow,scale] duration-300 ease-[var(--tt-ease)] hover:-translate-y-1.5 hover:shadow-[var(--tt-shadow-raised)] has-[a:active]:scale-[0.98] sm:aspect-[4/5]">
      <div className="absolute inset-0 -z-10 overflow-hidden rounded-[1.75rem]">
        <PhotoFill stock={OFFER_PHOTOS[offer][0]} alt="" />
      </div>
      <Relic
        kind={relicsFor([offer], 1)[0]!}
        className="absolute -top-5 -right-3 w-16 drop-shadow-[0_12px_14px_rgb(3_10_40/0.45)] transition-transform duration-500 ease-[var(--tt-ease-pop)] group-hover:-translate-y-2 group-hover:rotate-[24deg] sm:w-20"
      />
      <div className="grid gap-1.5 p-4 sm:p-5">
        <h3 className="tt-display text-3xl text-balance sm:text-4xl">
          {venues.length === 1 && only ? (
            <OfferLink
              venueId={only.id}
              offer={offer}
              resourceIds={here.filter((one) => one.venueId === only.id).map((one) => one.id)}
              gymOnly={all.every((one) => one.venueId !== only.id)}
              className={TILE_LINK}
            >
              {name}
            </OfferLink>
          ) : (
            <Link
              to="/"
              search={{ offer: offerSlug(offer) }}
              hash="venues"
              resetScroll={false}
              className={TILE_LINK}
            >
              {name}
            </Link>
          )}
        </h3>
        <p className="min-h-5 text-sm text-white/80">{price}</p>
        <p className="mt-1 w-fit rounded-full bg-white/12 px-2.5 py-1 text-xs font-medium ring-1 ring-white/20 backdrop-blur-md transition-colors group-hover:bg-volt group-hover:text-cobalt group-hover:ring-volt">
          {m.sports.venues(venues.length)}
        </p>
      </div>
    </article>
  );
}
