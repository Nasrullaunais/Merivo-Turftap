import { RESOURCE_TYPES, type ResourceType, type WalkInPayment } from "@turftap/contract";
import type { Resource, Slot, Venue } from "@turftap/contract/client";

// A wrong "paid in cash" records money nobody took; a wrong "pay later" only leaves a Balance.
export const DEFAULT_PAYMENT: WalkInPayment = "PAY_LATER";

/** The lengths a quick walk-in offers, kept to those a resource's slots add up to. */
const LENGTHS_MINUTES = [15, 30, 45, 60, 90, 120, 180];

/** The types of resource on show, in the contract's order. */
export const typesOf = (resources: Resource[]): ResourceType[] =>
  RESOURCE_TYPES.filter((type) => resources.some((resource) => resource.type === type));

/** Whether a booking of `minutes` is a whole number of this resource's slots. */
export const fits = (resource: Resource, minutes: number) =>
  minutes >= resource.slotMinutes && minutes % resource.slotMinutes === 0;

/** TOD-02: "1 hour", "1½ hours", "2 hours", built from the slot lengths of `resources`. */
export const lengthsFor = (resources: Resource[]) =>
  LENGTHS_MINUTES.filter((minutes) => resources.some((resource) => fits(resource, minutes)));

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

/** Soonest first, one choice per start time and venue, each naming the resource it gets. */
export function freeTimes(slots: Slot[], resources: Resource[], venues: Venue[]): FreeTime[] {
  const resourceOf = new Map(resources.map((resource) => [resource.id, resource]));
  const venueOf = new Map(venues.map((venue) => [venue.id, venue]));
  const seen = new Set<string>();
  const times: FreeTime[] = [];
  const sorted = [...slots].sort(
    (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt) || a.resourceId - b.resourceId,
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
