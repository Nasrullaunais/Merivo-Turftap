import { createFileRoute } from "@tanstack/react-router";

import { CardSkeletons } from "../components/CardSkeletons";
import { offerOfSlug, offerSlug } from "../components/sportLook";
import { Closing } from "../features/venues/Closing";
import { GymBand } from "../features/venues/GymBand";
import { HomeHero } from "../features/venues/HomeHero";
import { HowItWorks } from "../features/venues/HowItWorks";
import { SportTiles } from "../features/venues/SportTiles";
import { useBrowse } from "../features/venues/useBrowse";
import { VenueList } from "../features/venues/VenueList";
import m from "../i18n/en/home";
import venues from "../i18n/en/venues";
import { useTenant } from "../lib/tenant/useTenant";

type Search = { offer?: string };

export const Route = createFileRoute("/")({
  validateSearch: (search): Search => {
    const offer = offerOfSlug(search.offer);
    return offer ? { offer: offerSlug(offer) } : {};
  },
  staticData: { fullBleed: true },
  component: HomePage,
});

const SECTION = "mx-auto grid max-w-6xl scroll-mt-20 gap-6 px-4";
const HEADING = "tt-display text-5xl text-cobalt sm:text-6xl";

/** The business's front page: who they are, what they offer, where, and how booking works. */
function HomePage() {
  const { offer } = Route.useSearch();
  const tenant = useTenant().data!;
  const browse = useBrowse();
  const gyms = browse?.venues.filter((venue) => venue.hasGym) ?? [];

  return (
    <>
      <HomeHero tenant={tenant.name} browse={browse} />
      <div className="tt-sheet grid gap-20 pt-14 pb-20 sm:gap-28 sm:pt-20">
        {browse?.offers.length !== 0 && (
          <section id="sports" aria-labelledby="tt-sports" className={SECTION}>
            <h2 id="tt-sports" className={HEADING}>
              {m.sports.title}
            </h2>
            {browse ? (
              <SportTiles offers={browse.offers} all={browse.resources} />
            ) : (
              <CardSkeletons label={venues.loading} />
            )}
          </section>
        )}
        <section id="venues" aria-labelledby="tt-venues" className={SECTION}>
          <h2 id="tt-venues" className={HEADING}>
            {m.venues.title}
          </h2>
          <VenueList offer={offerOfSlug(offer)} />
        </section>
      </div>
      {browse && browse.venues.length > 0 && (
        <HowItWorks payAtVenueOnly={browse.venues.every((venue) => venue.payAtVenue)} />
      )}
      {browse && gyms.length > 0 && <GymBand gyms={gyms} all={browse.resources} />}
      <Closing />
    </>
  );
}
