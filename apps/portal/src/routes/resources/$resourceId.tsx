import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { LocalDate } from "@turftap/contract";

import { BandSkeleton } from "../../components/BandSkeleton";
import { NotFoundPage } from "../../components/NotFoundPanel";
import { ResourceBand } from "../../features/resources/ResourceBand";
import { useResource } from "../../features/resources/useResource";
import { JustTaken } from "../../features/slots/JustTaken";
import { SlotPicker } from "../../features/slots/SlotPicker";
import { useVenue } from "../../features/venues/useVenue";
import resources from "../../i18n/en/resources";
import { idParam, isMissing, throwIfFailed } from "../../lib/routing/addressRecord";

type ResourceSearch = { date?: string };

export const Route = createFileRoute("/resources/$resourceId")({
  params: {
    parse: ({ resourceId }) => ({ resourceId: idParam(resourceId) }),
    stringify: ({ resourceId }) => ({ resourceId: String(resourceId) }),
  },
  validateSearch: (search): ResourceSearch => {
    const date = LocalDate.safeParse(search.date);
    return date.success ? { date: date.data } : {};
  },
  component: ResourcePage,
});

/** POR-02: one court or table: its band with the price range, then a day and a time to pick. */
function ResourcePage() {
  const { resourceId } = Route.useParams();
  const { date } = Route.useSearch();
  const navigate = Route.useNavigate();
  const resource = useResource(resourceId);
  const venue = useVenue(resource.data?.venueId);
  const justTaken = useRouterState({ select: (state) => state.location.state.justTaken });

  throwIfFailed(resource.error, venue.error);
  if (isMissing(resource.error) || isMissing(venue.error))
    return <NotFoundPage {...resources.notFound} />;
  return (
    <>
      {resource.data && venue.data ? (
        <ResourceBand resource={resource.data} venue={venue.data} />
      ) : (
        <BandSkeleton label={resources.loading} />
      )}
      <div className="tt-sheet">
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-5 px-4 pt-8 pb-20 sm:pt-12">
          {justTaken && <JustTaken />}
          {resource.data && venue.data && (
            <SlotPicker
              resource={resource.data}
              venue={venue.data}
              date={date}
              onDateChange={(day) =>
                void navigate({ search: (previous) => ({ ...previous, date: day }), replace: true })
              }
              onBook={(choice) =>
                void navigate({
                  to: "/book",
                  search: (previous) => ({ ...previous, resourceId, ...choice }),
                })
              }
            />
          )}
        </div>
      </div>
    </>
  );
}
