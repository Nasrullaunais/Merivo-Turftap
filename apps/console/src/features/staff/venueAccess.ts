export type VenueAccess = { allVenues: boolean; venueIds: number[] };

export const EVERY_VENUE: VenueAccess = { allVenues: true, venueIds: [] };

/** Nothing picked yet, so the choice is made on purpose. */
export const NO_VENUE: VenueAccess = { allVenues: false, venueIds: [] };
