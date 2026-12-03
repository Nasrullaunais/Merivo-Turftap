import { createFileRoute, Navigate } from "@tanstack/react-router";

import { BandSkeleton } from "../../components/BandSkeleton";
import { headingArrival, SHEET_BODY } from "../../components/browseLook";
import { CardSkeletons } from "../../components/CardSkeletons";
import { NotFoundPage } from "../../components/NotFoundPanel";
import { sportOfSlug } from "../../components/sportLook";
import { useResources } from "../../features/resources/useResources";
import { ResourceCards } from "../../features/sports/ResourceCards";
import { SportBand } from "../../features/sports/SportBand";
import { useVenue } from "../../features/venues/useVenue";
import m from "../../i18n/en/sports";
import { idParam, isMissing, throwIfFailed } from "../../lib/routing/addressRecord";

export const Route = createFileRoute("/venues/$venueId_/sports/$sport")({
  params: {
    parse: ({ venueId, sport }) => ({ venueId: idParam(venueId), sport }),
    stringify: ({ venueId, sport }) => ({ venueId: String(venueId), sport }),
  },
  component: SportPage,
});

/** POR-02: one sport at a venue. Its courts or tables are told apart only here. */
function SportPage() {
  const { venueId, sport } = Route.useParams();
  const type = sportOfSlug(sport);
  const venue = useVenue(venueId);
  const { data: rentable, error: resourcesError } = useResources(venueId);
  const own = rentable?.filter((resource) => resource.type === type);

  throwIfFailed(venue.error, resourcesError);
  if (!type || isMissing(venue.error) || own?.length === 0) return <NotFoundPage {...m.notFound} />;
  const [only, ...others] = own ?? [];
  if (only && others.length === 0) {
    return <Navigate to="/resources/$resourceId" params={{ resourceId: only.id }} replace />;
  }
  if (!venue.data || !own) {
    return (
      <>
        <BandSkeleton label={m.loading} />
        <div className="tt-sheet">
          <div className={SHEET_BODY}>
            <CardSkeletons label={m.loading} count={2} className="min-h-[24rem]" />
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <SportBand venue={venue.data} type={type} resources={own} />
      <div className="tt-sheet">
        <div className={SHEET_BODY}>
          <section aria-labelledby="pick-title" className="grid gap-6">
            <h2 id="pick-title" className="tt-browse-heading tt-arrive" style={headingArrival()}>
              {m.pick[type]}
            </h2>
            <ResourceCards venue={venue.data} resources={own} />
          </section>
        </div>
      </div>
    </>
  );
}
