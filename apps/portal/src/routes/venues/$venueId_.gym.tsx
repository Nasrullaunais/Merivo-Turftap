import { createFileRoute } from "@tanstack/react-router";

import { BackLink } from "../../components/BackLink";
import { BandSkeleton } from "../../components/BandSkeleton";
import { SHEET_BODY } from "../../components/browseLook";
import { NotFoundPage } from "../../components/NotFoundPanel";
import { OpenPill } from "../../components/OpenPill";
import { PageBand } from "../../components/PageBand";
import { GymPlans } from "../../features/plans/GymPlans";
import { useVenue } from "../../features/venues/useVenue";
import m from "../../i18n/en/sports";
import venues from "../../i18n/en/venues";
import { idParam, isMissing, throwIfFailed } from "../../lib/routing/addressRecord";

export const Route = createFileRoute("/venues/$venueId_/gym")({
  params: {
    parse: ({ venueId }) => ({ venueId: idParam(venueId) }),
    stringify: ({ venueId }) => ({ venueId: String(venueId) }),
  },
  component: GymPage,
});

/** MEM-02: a venue's gym on its own page, apart from what is booked by the hour. */
function GymPage() {
  const { venueId } = Route.useParams();
  const { data: venue, error } = useVenue(venueId);

  throwIfFailed(error);
  if (isMissing(error) || venue?.hasGym === false) return <NotFoundPage {...m.notFound} />;
  return (
    <>
      {venue ? (
        <PageBand
          offers={["GYM"]}
          top={<BackLink to="/venues/$venueId" params={{ venueId }} label={venue.name} onBand />}
          title={<span className="uppercase">{m.names.GYM}</span>}
        >
          <p className="w-full">{m.at(venue.name)}</p>
          <OpenPill venue={venue} />
        </PageBand>
      ) : (
        <BandSkeleton label={venues.loadingVenue} />
      )}
      <div className="tt-sheet">
        <div className={SHEET_BODY}>{venue && <GymPlans venue={venue} />}</div>
      </div>
    </>
  );
}
