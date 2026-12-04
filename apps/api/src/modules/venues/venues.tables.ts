import {
  type BankAccount,
  DAY_STARTS_AT_MINUTE,
  DEFAULT_CANCELLATION_CUT_OFF_HOURS,
  DEFAULT_PAYMENT_TIME_LIMIT_MINUTES,
  DEFAULT_SERIES_PAYMENT_DAYS_BEFORE,
  DEFAULT_START_INTERVAL_MINUTES,
  FULL_AMOUNT_PERCENT,
  LONGEST_ONLINE_MAX_MINUTES,
  type OpenStretch,
  RESOURCE_TYPES,
} from "@turftap/contract";
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { idColumn, priceColumns, timestampColumns } from "../../lib/db/columns";
import { files } from "../files/files.tables";
import { tenantIdColumn } from "../platform/platform.tables";

export const DEFAULT_TIME_ZONE = "Asia/Colombo";
const DAY_ENDS_AT_MINUTE = DAY_STARTS_AT_MINUTE + 24 * 60;

export const venues = pgTable(
  "venues",
  {
    id: idColumn(),
    tenantId: tenantIdColumn(),
    name: text("name").notNull(),
    description: text("description"),
    address: text("address").notNull(),
    phone: text("phone").notNull(),
    timeZone: text("time_zone").notNull().default(DEFAULT_TIME_ZONE),
    openingHours: jsonb("opening_hours").$type<OpenStretch[]>().notNull(),
    bankAccount: jsonb("bank_account").$type<BankAccount>(),
    advancePercent: integer("advance_percent").notNull().default(FULL_AMOUNT_PERCENT),
    paymentTimeLimitMinutes: integer("payment_time_limit_minutes")
      .notNull()
      .default(DEFAULT_PAYMENT_TIME_LIMIT_MINUTES),
    cancellationCutOffHours: integer("cancellation_cut_off_hours")
      .notNull()
      .default(DEFAULT_CANCELLATION_CUT_OFF_HOURS),
    payAtVenue: boolean("pay_at_venue").notNull().default(false),
    seriesPaymentDaysBefore: integer("series_payment_days_before")
      .notNull()
      .default(DEFAULT_SERIES_PAYMENT_DAYS_BEFORE),
    hasGym: boolean("has_gym").notNull().default(false),
    repeatCheckIns: boolean("repeat_check_ins").notNull().default(true),
    active: boolean("active").notNull().default(true),
    ...timestampColumns(),
  },
  (table) => [
    index("venues_tenant_idx").on(table.tenantId),
    unique("venues_tenant_id_unique").on(table.tenantId, table.id),
    uniqueIndex("venues_tenant_name_unique")
      .on(table.tenantId, sql`lower(${table.name})`)
      .where(sql`${table.active}`),
  ],
);

export type VenueRow = typeof venues.$inferSelect;

export const closedDates = pgTable(
  "closed_dates",
  {
    id: idColumn(),
    tenantId: tenantIdColumn(),
    venueId: bigint("venue_id", { mode: "number" }).notNull(),
    date: date("date", { mode: "string" }).notNull(),
    reason: text("reason"),
    ...timestampColumns(),
  },
  (table) => [
    index("closed_dates_tenant_idx").on(table.tenantId),
    foreignKey({
      name: "closed_dates_venue_fk",
      columns: [table.tenantId, table.venueId],
      foreignColumns: [venues.tenantId, venues.id],
    }),
    uniqueIndex("closed_dates_venue_date_unique").on(table.venueId, table.date),
  ],
);

export const resourceType = pgEnum("resource_type", RESOURCE_TYPES);

export const resources = pgTable(
  "resources",
  {
    id: idColumn(),
    tenantId: tenantIdColumn(),
    venueId: bigint("venue_id", { mode: "number" }).notNull(),
    name: text("name").notNull(),
    type: resourceType("type").notNull(),
    slotMinutes: integer("slot_minutes").notNull(),
    startIntervalMinutes: integer("start_interval_minutes")
      .notNull()
      .default(DEFAULT_START_INTERVAL_MINUTES),
    longestOnlineMinutes: integer("longest_online_minutes").notNull(),
    ...priceColumns(),
    active: boolean("active").notNull().default(true),
    ...timestampColumns(),
  },
  (table) => [
    index("resources_tenant_idx").on(table.tenantId),
    unique("resources_tenant_id_unique").on(table.tenantId, table.id),
    unique("resources_tenant_venue_id_unique").on(table.tenantId, table.venueId, table.id),
    foreignKey({
      name: "resources_venue_fk",
      columns: [table.tenantId, table.venueId],
      foreignColumns: [venues.tenantId, venues.id],
    }),
    index("resources_venue_idx").on(table.venueId),
    uniqueIndex("resources_venue_name_unique")
      .on(table.venueId, sql`lower(${table.name})`)
      .where(sql`${table.active}`),
    check("resources_slot_minutes_allowed", sql`${table.slotMinutes} IN (15, 30, 60)`),
    check(
      "resources_start_interval_allowed",
      sql`${table.startIntervalMinutes} IN (15, 30, 60) AND ${table.startIntervalMinutes} <= ${table.slotMinutes}`,
    ),
    check(
      "resources_longest_online_allowed",
      sql`${table.longestOnlineMinutes} % ${table.slotMinutes} = 0 AND ${table.longestOnlineMinutes} BETWEEN ${table.slotMinutes} AND ${sql.raw(String(LONGEST_ONLINE_MAX_MINUTES))}`,
    ),
  ],
);

export type ResourceRow = typeof resources.$inferSelect;

/** A rule may not overlap another for the same resource; see migration 0004_price_rules_no_overlap. */
export const priceRules = pgTable(
  "price_rules",
  {
    id: idColumn(),
    tenantId: tenantIdColumn(),
    resourceId: bigint("resource_id", { mode: "number" }).notNull(),
    weekdays: integer("weekdays").array().notNull(),
    startMinute: integer("start_minute").notNull(),
    endMinute: integer("end_minute").notNull(),
    ...priceColumns(),
    ...timestampColumns(),
  },
  (table) => [
    index("price_rules_tenant_idx").on(table.tenantId),
    foreignKey({
      name: "price_rules_resource_fk",
      columns: [table.tenantId, table.resourceId],
      foreignColumns: [resources.tenantId, resources.id],
    }),
    index("price_rules_resource_idx").on(table.resourceId),
    // ADR 0015: one weekday's day runs from 04:00 to 04:00 the next morning.
    check(
      "price_rules_within_day",
      sql`${table.startMinute} >= ${sql.raw(String(DAY_STARTS_AT_MINUTE))} AND ${table.endMinute} > ${table.startMinute} AND ${table.endMinute} <= ${sql.raw(String(DAY_ENDS_AT_MINUTE))}`,
    ),
  ],
);

export type PriceRuleRow = typeof priceRules.$inferSelect;

/** Blocks may not overlap on one resource; see migration 0009_blocked_times_no_overlap. */
export const blockedTimes = pgTable(
  "blocked_times",
  {
    id: idColumn(),
    tenantId: tenantIdColumn(),
    resourceId: bigint("resource_id", { mode: "number" }).notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    reason: text("reason"),
    ...timestampColumns(),
  },
  (table) => [
    index("blocked_times_tenant_idx").on(table.tenantId),
    foreignKey({
      name: "blocked_times_resource_fk",
      columns: [table.tenantId, table.resourceId],
      foreignColumns: [resources.tenantId, resources.id],
    }),
    index("blocked_times_resource_idx").on(table.resourceId),
  ],
);

export type BlockedTimeRow = typeof blockedTimes.$inferSelect;

/** A photo of a venue or of one resource: exactly one of the two is set. */
export const photos = pgTable(
  "photos",
  {
    id: idColumn(),
    tenantId: tenantIdColumn(),
    venueId: bigint("venue_id", { mode: "number" }),
    resourceId: bigint("resource_id", { mode: "number" }),
    fileId: bigint("file_id", { mode: "number" }).notNull(),
    position: integer("position").notNull(),
    ...timestampColumns(),
  },
  (table) => [
    index("photos_tenant_idx").on(table.tenantId),
    foreignKey({
      name: "photos_venue_fk",
      columns: [table.tenantId, table.venueId],
      foreignColumns: [venues.tenantId, venues.id],
    }),
    foreignKey({
      name: "photos_resource_fk",
      columns: [table.tenantId, table.resourceId],
      foreignColumns: [resources.tenantId, resources.id],
    }),
    foreignKey({
      name: "photos_file_fk",
      columns: [table.tenantId, table.fileId],
      foreignColumns: [files.tenantId, files.id],
    }),
    index("photos_venue_idx").on(table.venueId),
    index("photos_resource_idx").on(table.resourceId),
    uniqueIndex("photos_file_unique").on(table.fileId),
    check("photos_one_owner", sql`num_nonnulls(${table.venueId}, ${table.resourceId}) = 1`),
  ],
);

export type PhotoRow = typeof photos.$inferSelect;
