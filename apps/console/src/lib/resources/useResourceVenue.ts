import { useQuery } from "@tanstack/react-query";
import { getResourceOptions, getVenueOptions } from "@turftap/contract/client/react-query";

/** A resource and the venue it belongs to: its time zone and opening hours shape its page. */
export function useResourceVenue(resourceId: number) {
  const { data: resource } = useQuery({
    ...getResourceOptions({ path: { id: resourceId } }),
    select: (reply) => reply.data,
  });
  const { data: venue } = useQuery({
    ...getVenueOptions({ path: { id: resource?.venueId ?? 0 } }),
    enabled: resource !== undefined,
    select: (reply) => reply.data,
  });
  return { resource, venue };
}
