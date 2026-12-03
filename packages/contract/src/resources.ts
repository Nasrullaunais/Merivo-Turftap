import { z } from "zod";

import { Id, Money, PriceInput, QueryBoolean, Timestamp } from "./common";

const MAX_NAME_LENGTH = 80;
/** The allowed slot lengths, and the allowed Start Intervals. */
export const RESOURCE_MINUTES = [15, 30, 60] as const;
export const DEFAULT_START_INTERVAL_MINUTES = 30;
export const INTERVAL_LONGER_THAN_SLOT = "Must not be longer than the slot length";
/** Longest online booking: whole slots, up to this many minutes (D-104). */
export const LONGEST_ONLINE_MAX_MINUTES = 360;
export const LONGEST_ONLINE_INVALID = "Must be whole slots, from one slot to 6 hours";

export const RESOURCE_TYPES = ["FUTSAL_COURT", "TABLE_TENNIS_TABLE", "POOL_TABLE"] as const;
export const ResourceType = z.enum(RESOURCE_TYPES).meta({ id: "ResourceType" });
export type ResourceType = z.output<typeof ResourceType>;

/** Where a new resource's Longest online booking starts. */
export const DEFAULT_LONGEST_ONLINE_MINUTES: Record<ResourceType, number> = {
  FUTSAL_COURT: 180,
  TABLE_TENNIS_TABLE: 120,
  POOL_TABLE: 120,
};

/** Each Longest online booking a resource with this slot length can have, shortest first. */
export const longestOnlineChoices = (slotMinutes: number) =>
  Array.from(
    { length: Math.floor(LONGEST_ONLINE_MAX_MINUTES / slotMinutes) },
    (_, index) => (index + 1) * slotMinutes,
  );

export const fitsLongestOnline = (minutes: number, slotMinutes: number) =>
  longestOnlineChoices(slotMinutes).includes(minutes);

const ResourceMinutes = z.literal(RESOURCE_MINUTES);

export const Resource = z
  .object({
    id: Id,
    venueId: Id,
    name: z.string(),
    type: ResourceType,
    slotMinutes: z.number().int(),
    startIntervalMinutes: z.number().int(),
    longestOnlineMinutes: z.number().int(),
    price: Money,
    active: z.boolean(),
    createdAt: Timestamp,
    updatedAt: Timestamp,
  })
  .meta({ id: "Resource" });

const resourceFields = {
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH),
  type: ResourceType,
  slotMinutes: ResourceMinutes,
  startIntervalMinutes: ResourceMinutes,
  longestOnlineMinutes: z.number().int(),
  price: PriceInput,
};

export const CreateResource = z
  .object({
    venueId: Id,
    ...resourceFields,
    startIntervalMinutes: resourceFields.startIntervalMinutes.default(
      DEFAULT_START_INTERVAL_MINUTES,
    ),
    /** Left out: 3 hours for a court, 2 hours for a table. */
    longestOnlineMinutes: resourceFields.longestOnlineMinutes.optional(),
  })
  .refine((resource) => resource.startIntervalMinutes <= resource.slotMinutes, {
    message: INTERVAL_LONGER_THAN_SLOT,
    path: ["startIntervalMinutes"],
  })
  .refine(
    (resource) =>
      resource.longestOnlineMinutes === undefined ||
      fitsLongestOnline(resource.longestOnlineMinutes, resource.slotMinutes),
    { message: LONGEST_ONLINE_INVALID, path: ["longestOnlineMinutes"] },
  )
  .meta({ id: "CreateResource" });

// A resource never moves to another venue, so venueId can't be changed.
export const UpdateResource = z.object(resourceFields).partial().meta({ id: "UpdateResource" });

export const ResourceFilters = z.object({
  venueId: z.coerce.number().pipe(Id).optional(),
  active: QueryBoolean.optional(),
});

export const RESOURCE_SORT_FIELDS = ["name", "createdAt"] as const;

export type Resource = z.output<typeof Resource>;
export type CreateResource = z.output<typeof CreateResource>;
export type UpdateResource = z.output<typeof UpdateResource>;
export type ResourceFilters = z.output<typeof ResourceFilters>;
