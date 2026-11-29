import {
  HISTORY_ACTOR_TYPES,
  type HistoryAction,
  type HistoryChanges,
  type HistorySubjectType,
} from "@turftap/contract";
import { bigint, index, jsonb, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";

import { idColumn } from "../../lib/db/columns";
import { tenantIdColumn } from "../platform/platform.tables";

export const historyActorType = pgEnum("history_actor_type", HISTORY_ACTOR_TYPES);

/**
 * ADR 0013: one row per change, never edited or deleted (a trigger refuses it). Ids have no
 * foreign keys, so History outlives the records it names.
 */
export const historyEntries = pgTable(
  "history_entries",
  {
    id: idColumn(),
    tenantId: tenantIdColumn(),
    /** Null for records that belong to the whole tenant, such as staff. */
    venueId: bigint("venue_id", { mode: "number" }),
    subjectType: text("subject_type").$type<HistorySubjectType>().notNull(),
    subjectId: bigint("subject_id", { mode: "number" }).notNull(),
    action: text("action").$type<HistoryAction>().notNull(),
    changes: jsonb("changes").$type<HistoryChanges>().notNull(),
    reason: text("reason"),
    actorType: historyActorType("actor_type").notNull(),
    userId: bigint("user_id", { mode: "number" }),
    customerId: bigint("customer_id", { mode: "number" }),
    requestId: text("request_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("history_entries_subject_idx").on(table.tenantId, table.subjectType, table.subjectId),
    index("history_entries_tenant_created_idx").on(table.tenantId, table.createdAt),
  ],
);

export type NewHistoryEntry = Omit<typeof historyEntries.$inferInsert, "id" | "createdAt">;
