import type { Resource, Venue } from "@turftap/contract/client";

import { offersOf, type Offer } from "../../components/sportLook";
import { useAllResources } from "./useAllResources";
import { useVenues } from "./useVenues";

export type OfferSummary = { offer: Offer; venues: Venue[]; resources: Resource[] };

/** "Colombo 03" → "Colombo": the town at the end of an address. */
const townOf = (address: string) =>
  address
    .split(",")
    .at(-1)!
    .replace(/\s*\d+\s*$/u, "")
    .trim();

/** Everything the business offers, which venues offer it, and the towns they are in. */
export function useBrowse() {
  const venues = useVenues();
  const all = useAllResources();
  if (!venues.data || (venues.data.length && !all.data)) return undefined;
  const resources = all.data ?? [];
  const offered = venues.data.map((venue) => {
    const own = resources.filter((resource) => resource.venueId === venue.id);
    return { venue, own, offers: offersOf(own, venue.hasGym) };
  });
  const offers = [...new Set(offered.flatMap((one) => one.offers))].map((offer): OfferSummary => ({
    offer,
    venues: offered.filter((one) => one.offers.includes(offer)).map((one) => one.venue),
    resources: resources.filter((resource) => resource.type === offer),
  }));
  const towns = [...new Set(venues.data.map((venue) => townOf(venue.address)).filter(Boolean))];
  return { venues: venues.data, resources, offers, towns };
}
