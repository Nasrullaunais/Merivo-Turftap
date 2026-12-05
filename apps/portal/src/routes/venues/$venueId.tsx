import { createFileRoute } from "@tanstack/react-router";

import { BandSkeleton } from "../../components/BandSkeleton";
import { headingArrival, SHEET_BODY } from "../../components/browseLook";
import { CardSkeletons } from "../../components/CardSkeletons";
import { NotFoundPage, NotFoundPanel } from "../../components/NotFoundPanel";
import { offersOf } from "../../components/sportLook";
import { GymCard } from "../../features/plans/GymCard";
import { GymPlans } from "../../features/plans/GymPlans";
import { useResources } from "../../features/resources/useResources";
import { SportCards } from "../../features/sports/SportCards";
import { useVenue } from "../../features/venues/useVenue";
import { VenueBand } from "../../features/venues/VenueBand";
import resources from "../../i18n/en/resources";
import sports from "../../i18n/en/sports";
import venues from "../../i18n/en/venues";
import { idParam, isMissing, throwIfFailed } from "../../lib/routing/addressRecord";

export const Route = createFileRoute("/venues/$venueId")({
  params: {
    parse: ({ venueId }) => ({ venueId: idParam(venueId) }),
    stringify: ({ venueId }) => ({ venueId: String(venueId) }),
  },
  component: VenuePage,
});

/** POR-02: a venue's sports and its gym, each on its own card, so each leads to its own page. */
function VenuePage() {
  const { venueId } = Route.useParams();
  const { data: venue, error } = useVenue(venueId);
  const { data: rentable, error: resourcesError } = useResources(venueId);

  throwIfFailed(error, resourcesError);
  if (isMissing(error)) return <NotFoundPage {...resources.notFound} />;
  if (!venue || !rentable) {
    return (
      <>
        <BandSkeleton label={venues.loadingVenue} />
        <div className="tt-sheet">
          <div className={SHEET_BODY}>
            <CardSkeletons label={sports.loading} count={2} className="min-h-[27rem]" />
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <VenueBand venue={venue} offers={offersOf(rentable, venue.hasGym)} />
      <div className="tt-sheet">
        <div className={SHEET_BODY}>
          {rentable.length === 0 && !venue.hasGym ? (
            <NotFoundPanel {...resources.nothingHere} under />
          ) : rentable.length === 0 ? (
            <GymPlans venue={venue} />
          ) : (
            <>
              <section aria-labelledby="sports-title" className="grid gap-6">
                <h2
                  id="sports-title"
                  className="tt-browse-heading tt-arrive"
                  style={headingArrival()}
                >
                  {sports.bookTitle}
                </h2>
                <SportCards venue={venue} resources={rentable} />
              </section>
              <GymCard venue={venue} />
            </>
          )}
        </div>
      </div>
    </>
  );
}
