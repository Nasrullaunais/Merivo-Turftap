import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  foreignKey,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  unique,
} from "drizzle-orm/pg-core";

import { STAFF_ROLES } from "../../lib/auth/context";
import { idColumn, timestampColumns } from "../../lib/db/columns";
import { tenantIdColumn, users } from "../platform/platform.tables";
import { venues } from "../venues/venues.tables";

export const staffRole = pgEnum("staff_role", STAFF_ROLES);

export const staff = pgTable(
  "staff",
  {
    id: idColumn(),
    tenantId: tenantIdColumn(),
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id),
    /** D-102: each tenant names its own staff. Null only for staff added before names. */
    name: text("name"),
    role: staffRole("role").notNull(),
    /** When false, the staff member works only at the venues listed in staff_venues. */
    allVenues: boolean("all_venues").notNull().default(true),
    ...timestampColumns(),
  },
  (table) => [
    unique("staff_tenant_user_unique").on(table.tenantId, table.userId),
    unique("staff_tenant_id_unique").on(table.tenantId, table.id),
    index("staff_user_idx").on(table.userId),
    check("staff_owner_all_venues", sql`${table.role} <> 'OWNER' OR ${table.allVenues}`),
  ],
);

export type StaffRow = typeof staff.$inferSelect;

/** D-64: History says the staff member's name or phone changed but keeps neither value. */
export const STAFF_PERSONAL_FIELDS = ["name", "phone"] as const;

export const staffVenues = pgTable(
  "staff_venues",
  {
    tenantId: tenantIdColumn(),
    staffId: bigint("staff_id", { mode: "number" }).notNull(),
    venueId: bigint("venue_id", { mode: "number" }).notNull(),
  },
  (table) => [
    primaryKey({ name: "staff_venues_pk", columns: [table.staffId, table.venueId] }),
    index("staff_venues_tenant_idx").on(table.tenantId),
    index("staff_venues_venue_idx").on(table.venueId),
    foreignKey({
      name: "staff_venues_staff_fk",
      columns: [table.tenantId, table.staffId],
      foreignColumns: [staff.tenantId, staff.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "staff_venues_venue_fk",
      columns: [table.tenantId, table.venueId],
      foreignColumns: [venues.tenantId, venues.id],
    }),
  ],
);
