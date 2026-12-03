import { type Currency, PAYMENT_KINDS, PAYMENT_STATUSES } from "@turftap/contract";
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

import { idColumn, timestampColumns } from "../../lib/db/columns";
import { bookings } from "../bookings/bookings.tables";
import { files } from "../files/files.tables";
import { memberships } from "../memberships/memberships.tables";
import { tenantIdColumn, users } from "../platform/platform.tables";

export const paymentKind = pgEnum("payment_kind", PAYMENT_KINDS);
export const paymentStatus = pgEnum("payment_status", PAYMENT_STATUSES);

export const payments = pgTable(
  "payments",
  {
    id: idColumn(),
    tenantId: tenantIdColumn(),
    /** The booking's or membership's venue, so staff limited to some venues are filtered directly. */
    venueId: bigint("venue_id", { mode: "number" }).notNull(),
    bookingId: bigint("booking_id", { mode: "number" }),
    membershipId: bigint("membership_id", { mode: "number" }),
    kind: paymentKind("kind").notNull(),
    status: paymentStatus("status").notNull(),
    /** Cents, negative for a refund. */
    amount: bigint("amount", { mode: "number" }).notNull(),
    currency: text("currency").$type<Currency>().notNull(),
    note: text("note"),
    rejectReason: text("reject_reason"),
    /** A transfer's receipt. One receipt file pays once. */
    fileId: bigint("file_id", { mode: "number" }).unique("payments_file_unique"),
    createdBy: bigint("created_by", { mode: "number" }).references(() => users.id),
    /** When the money counts (SUM-01): a receipt's Receipt Check, or cash or a refund being recorded. */
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decidedBy: bigint("decided_by", { mode: "number" }).references(() => users.id),
    ...timestampColumns(),
  },
  (table) => [
    index("payments_tenant_idx").on(table.tenantId),
    index("payments_venue_decided_at_idx").on(table.venueId, table.decidedAt),
    index("payments_booking_idx").on(table.bookingId),
    index("payments_venue_idx").on(table.venueId),
    index("payments_membership_idx").on(table.membershipId),
    unique("payments_tenant_id_unique").on(table.tenantId, table.id),
    foreignKey({
      name: "payments_booking_fk",
      columns: [table.tenantId, table.venueId, table.bookingId],
      foreignColumns: [bookings.tenantId, bookings.venueId, bookings.id],
    }),
    foreignKey({
      name: "payments_membership_fk",
      columns: [table.tenantId, table.venueId, table.membershipId],
      foreignColumns: [memberships.tenantId, memberships.venueId, memberships.id],
    }),
    foreignKey({
      name: "payments_file_fk",
      columns: [table.tenantId, table.fileId],
      foreignColumns: [files.tenantId, files.id],
    }),
    check(
      "payments_for_one_thing",
      sql`num_nonnulls(${table.bookingId}, ${table.membershipId}) = 1`,
    ),
  ],
);

export type PaymentRow = typeof payments.$inferSelect;
export type NewPayment = Omit<typeof payments.$inferInsert, "id" | "tenantId">;

/** PAY-03, PAY-06: the Receipt Reading of a transfer, saved once by the `read-receipt` job. */
export const receiptReadings = pgTable(
  "receipt_readings",
  {
    paymentId: bigint("payment_id", { mode: "number" }).primaryKey(),
    tenantId: tenantIdColumn(),
    unreadable: boolean("unreadable").notNull(),
    /** Cents. */
    amount: bigint("amount", { mode: "number" }),
    currency: text("currency").$type<Currency>(),
    paidOn: date("paid_on", { mode: "string" }),
    bank: text("bank"),
    /** Upper case without spaces or dashes, so the same reference typed two ways still matches. */
    reference: text("reference"),
    amountMatches: boolean("amount_matches"),
    dateRecent: boolean("date_recent"),
    referenceNew: boolean("reference_new"),
    duplicateOf: bigint("duplicate_of", { mode: "number" }),
    ...timestampColumns(),
  },
  (table) => [
    index("receipt_readings_tenant_reference_idx").on(table.tenantId, table.reference),
    foreignKey({
      name: "receipt_readings_payment_fk",
      columns: [table.tenantId, table.paymentId],
      foreignColumns: [payments.tenantId, payments.id],
    }),
    foreignKey({
      name: "receipt_readings_duplicate_of_fk",
      columns: [table.tenantId, table.duplicateOf],
      foreignColumns: [payments.tenantId, payments.id],
    }),
  ],
);

export type ReceiptReadingRow = typeof receiptReadings.$inferSelect;
export type NewReceiptReading = Omit<
  typeof receiptReadings.$inferInsert,
  "tenantId" | "createdAt" | "updatedAt"
>;
