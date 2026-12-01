import { useQuery } from "@tanstack/react-query";
import type { Venue } from "@turftap/contract/client";
import {
  listClosedDatesOptions,
  listPhotosOptions,
  listResourcesOptions,
} from "@turftap/contract/client/react-query";

import { useNow } from "../../lib/time/useNow";
import { openStateAt, readinessOf } from "./venueModel";

// The same queries (and sizes) the venue page's own sections use, so they share one fetch.
const LIST_SIZE = 100;

/** What a venue holds and whether it's open now: for its card and the top of its page. */
export function useVenueFacts(venue: Venue | undefined) {
  const venueId = venue?.id ?? 0;
  const now = useNow();
  const resources = useQuery({
    ...listResourcesOptions({ query: { venueId, size: LIST_SIZE } }),
    enabled: !!venue,
    select: (reply) => reply.data.content,
  });
  const photos = useQuery({
    ...listPhotosOptions({ query: { venueId, size: LIST_SIZE } }),
    enabled: !!venue,
    select: (reply) => reply.data.content,
  });
  // The browser's date, as the Closed Dates list asks for, so both share one fetch.
  const today = now.toLocaleDateString("en-CA");
  const closedDates = useQuery({
    ...listClosedDatesOptions({ query: { venueId, from: today, size: LIST_SIZE } }),
    enabled: !!venue,
    select: (reply) => reply.data.content,
  });

  const working = resources.data?.filter((resource) => resource.active);
  return {
    working,
    cover: photos.data?.[0],
    photoCount: photos.data?.length,
    closedDates: closedDates.data,
    open: venue && openStateAt(now, venue, closedDates.data),
    readiness:
      venue && working && photos.data
        ? readinessOf(venue, working.length, photos.data.length)
        : undefined,
  };
}
