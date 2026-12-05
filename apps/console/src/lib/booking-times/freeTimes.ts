import type { Resource, Slot, Venue } from "@turftap/contract/client";

/** Whether a booking of `minutes` is a whole number of this resource's slots. */
export const fits = (resource: Resource, minutes: number) =>
  minutes >= resource.slotMinutes && minutes % resource.slotMinutes === 0;

/**
 * One availability call per slot length, as `slots` counts each resource's own slots: an hour
 * is 1 slot of a 60-minute court but 2 of a 30-minute one.
 */
export function slotGroups(resources: Resource[], minutes: number) {
  const groups = new Map<number, Set<number>>();
  for (const resource of resources.filter((each) => fits(each, minutes))) {
    const ids = groups.get(resource.slotMinutes) ?? new Set<number>();
    groups.set(resource.slotMinutes, ids.add(resource.id));
  }
  return [...groups].map(([slotMinutes, resourceIds]) => ({
    slots: minutes / slotMinutes,
    resourceIds,
  }));
}

export type FreeTime = { slot: Slot; resource: Resource; venue: Venue };

/**
 * Soonest first, one choice per start time and venue, each naming the resource it gets:
 * `preferred` when it is free then, else the first one.
 */
export function freeTimes(
  slots: Slot[],
  resources: Resource[],
  venues: Venue[],
  preferred?: number,
): FreeTime[] {
  const resourceOf = new Map(resources.map((resource) => [resource.id, resource]));
  const venueOf = new Map(venues.map((venue) => [venue.id, venue]));
  const seen = new Set<string>();
  const times: FreeTime[] = [];
  const rank = (slot: Slot) => (slot.resourceId === preferred ? -1 : slot.resourceId);
  const sorted = [...slots].sort(
    (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt) || rank(a) - rank(b),
  );
  for (const slot of sorted) {
    const resource = resourceOf.get(slot.resourceId);
    const venue = resource && venueOf.get(resource.venueId);
    const key = `${slot.startsAt}-${resource?.venueId}`;
    if (!resource || !venue || !slot.free || seen.has(key)) continue;
    seen.add(key);
    times.push({ slot, resource, venue });
  }
  return times;
}
