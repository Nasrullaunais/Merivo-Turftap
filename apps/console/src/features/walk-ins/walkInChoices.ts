import { RESOURCE_TYPES, type ResourceType, type WalkInPayment } from "@turftap/contract";
import type { Resource } from "@turftap/contract/client";

import { fits } from "../../lib/booking-times/freeTimes";

// A wrong "paid in cash" records money nobody took; a wrong "pay later" only leaves a Balance.
export const DEFAULT_PAYMENT: WalkInPayment = "PAY_LATER";

/** The lengths a quick walk-in offers, kept to those a resource's slots add up to. */
const LENGTHS_MINUTES = [15, 30, 45, 60, 90, 120, 180];

/** The types of resource on show, in the contract's order. */
export const typesOf = (resources: Resource[]): ResourceType[] =>
  RESOURCE_TYPES.filter((type) => resources.some((resource) => resource.type === type));

/** TOD-02: "1 hour", "1½ hours", "2 hours", built from the slot lengths of `resources`. */
export const lengthsFor = (resources: Resource[]) =>
  LENGTHS_MINUTES.filter((minutes) => resources.some((resource) => fits(resource, minutes)));
