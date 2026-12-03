import { z } from "zod";

import { Id, LocalTime, Money, PriceInput, Timestamp } from "./common";
import { dayMinuteOf, Weekday } from "./venues";

const DAYS_IN_WEEK = 7;

export const PriceRule = z
  .object({
    id: Id,
    resourceId: Id,
    weekdays: z.array(Weekday),
    /** Times before 04:00 are after midnight: 22:00 to 02:00 ends at 2 am the next day. */
    startTime: LocalTime,
    endTime: LocalTime,
    price: Money,
    createdAt: Timestamp,
    updatedAt: Timestamp,
  })
  .meta({ id: "PriceRule" });

const Weekdays = z
  .array(Weekday)
  .min(1)
  .max(DAYS_IN_WEEK)
  .refine((days) => new Set(days).size === days.length, {
    message: "Each weekday may appear once",
  });

const priceRuleFields = {
  weekdays: Weekdays,
  startTime: LocalTime,
  endTime: LocalTime,
  price: PriceInput,
};

/** ADR 0014: like an Open Stretch, a time before 04:00 is after midnight. */
export const priceRuleEndsAfterStart = (rule: { startTime?: string; endTime?: string }) =>
  rule.startTime === undefined ||
  rule.endTime === undefined ||
  dayMinuteOf(rule.startTime) < dayMinuteOf(rule.endTime, "end");
const END_AFTER_START = {
  message: "Must end after it starts, by 04:00 the next morning",
  path: ["endTime"],
};

export const CreatePriceRule = z
  .object({ resourceId: Id, ...priceRuleFields })
  .refine(priceRuleEndsAfterStart, END_AFTER_START)
  .meta({ id: "CreatePriceRule" });

// A Price Rule never moves to another resource, so resourceId can't be changed.
export const UpdatePriceRule = z
  .object(priceRuleFields)
  .partial()
  .refine(priceRuleEndsAfterStart, END_AFTER_START)
  .meta({ id: "UpdatePriceRule" });

export const PriceRuleFilters = z.object({
  resourceId: z.coerce.number().pipe(Id).optional(),
});

export const PRICE_RULE_SORT_FIELDS = ["startTime", "createdAt"] as const;

export type PriceRule = z.output<typeof PriceRule>;
export type CreatePriceRule = z.output<typeof CreatePriceRule>;
export type UpdatePriceRule = z.output<typeof UpdatePriceRule>;
export type PriceRuleFilters = z.output<typeof PriceRuleFilters>;
