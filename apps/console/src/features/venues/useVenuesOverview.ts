import { useQuery } from "@tanstack/react-query";
import { MAX_PAGE_SIZE } from "@turftap/contract";
import { listClosedDatesOptions, listResourcesOptions } from "@turftap/contract/client/react-query";

import { useNow } from "../../lib/time/useNow";
import { useVenues } from "./useVenues";
import { openStateAt, readinessOf } from "./venueModel";

/** Across all venues: how many are open now, what they hold, and how many aren't ready yet. */
export function useVenuesOverview() {
  const now = useNow();
  const venues = useVenues();
  const working = useQuery({
    ...listResourcesOptions({ query: { active: "true", size: MAX_PAGE_SIZE } }),
    select: (reply) => reply.data.content,
  });
  const closed = useQuery({
    ...listClosedDatesOptions({
      query: { from: now.toLocaleDateString("en-CA"), size: MAX_PAGE_SIZE },
    }),
    select: (reply) => reply.data.content,
  });

  if (!venues.data || !working.data || !closed.data) return undefined;
  const active = venues.data.filter((venue) => venue.active);
  const resources = working.data.filter((resource) =>
    active.some((venue) => venue.id === resource.venueId),
  );
  const isOpen = (venue: (typeof active)[number]) =>
    openStateAt(
      now,
      venue,
      closed.data.filter((day) => day.venueId === venue.id),
    ).kind === "open";
  const holds = (venueId: number) =>
    resources.filter((resource) => resource.venueId === venueId).length;
  return {
    venues: active.length,
    /** One per venue, in list order: whether it's open now. */
    open: active.map(isOpen),
    openNow: active.filter(isOpen).length,
    resources,
    toFinish: active.filter((venue) => readinessOf(venue, holds(venue.id), 0).missing.length > 0)
      .length,
  };
}
