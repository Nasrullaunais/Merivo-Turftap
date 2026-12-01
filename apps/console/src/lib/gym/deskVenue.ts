/** A desk usually stands at one venue, so the venue picked last time opens first. */
const DESK_VENUE_KEY = "tt.checkInVenue";

export const rememberedDeskVenue = () => Number(localStorage.getItem(DESK_VENUE_KEY));

export const rememberDeskVenue = (venueId: number) =>
  localStorage.setItem(DESK_VENUE_KEY, String(venueId));
