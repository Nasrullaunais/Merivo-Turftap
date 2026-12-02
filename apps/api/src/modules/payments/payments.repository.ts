import type { PaymentFilters, PaymentStatus, ReceiptReading } from "@turftap/contract";
import { aliasedTable, and, asc, eq, gte, inArray, lt, or, type SQL, sql } from "drizzle-orm";

import { db, pageOf, type PageRequest, sortBy } from "../../lib/db";
import {
  type NewPayment,
  type NewReceiptReading,
  type PaymentRow,
  payments,
  receiptReadings,
} from "./payments.tables";

const SORTABLE = { createdAt: payments.createdAt };

const inVenues = (venueIds: number[] | undefined) =>
  venueIds && inArray(payments.venueId, venueIds);

const toPayment = ({ amount, currency, ...row }: PaymentRow) => ({
  ...row,
  amount: { amount, currency },
});

export async function insert(tenantId: number, values: NewPayment) {
  const [payment] = await db()
    .insert(payments)
    .values({ ...values, tenantId })
    .returning();
  return toPayment(payment!);
}

/** With `lock`, no other transaction can change the row until this one ends. */
export async function findById(
  tenantId: number,
  id: number,
  venueIds: number[] | undefined,
  lock?: "update",
) {
  const query = db()
    .select()
    .from(payments)
    .where(and(eq(payments.tenantId, tenantId), eq(payments.id, id), inVenues(venueIds)));
  const [payment] = await (lock ? query.for(lock) : query);
  return payment && toPayment(payment);
}

export function list(
  tenantId: number,
  venueIds: number[] | undefined,
  filters: PaymentFilters,
  page: PageRequest<keyof typeof SORTABLE>,
) {
  const conditions: (SQL | undefined)[] = [eq(payments.tenantId, tenantId), inVenues(venueIds)];
  if (filters.bookingId !== undefined) conditions.push(eq(payments.bookingId, filters.bookingId));
  if (filters.membershipId !== undefined)
    conditions.push(eq(payments.membershipId, filters.membershipId));
  if (filters.kind !== undefined) conditions.push(eq(payments.kind, filters.kind));
  if (filters.status !== undefined) conditions.push(eq(payments.status, filters.status));
  const where = and(...conditions);
  return pageOf(
    page,
    db()
      .select()
      .from(payments)
      .where(where)
      .orderBy(...sortBy(page, SORTABLE, payments.id))
      .limit(page.size)
      .offset(page.page * page.size)
      .then((rows) => rows.map(toPayment)),
    db().$count(payments, where),
  );
}

/** Changes the status only if it is still `from`; returns nothing if someone got there first. */
export async function setStatus(
  tenantId: number,
  id: number,
  from: PaymentStatus,
  to: PaymentStatus,
  changes: Partial<Pick<NewPayment, "rejectReason" | "decidedAt" | "decidedBy" | "amount">> = {},
) {
  const [payment] = await db()
    .update(payments)
    .set({ ...changes, status: to })
    .where(and(eq(payments.tenantId, tenantId), eq(payments.id, id), eq(payments.status, from)))
    .returning();
  return payment && toPayment(payment);
}

/** Each booking's or membership's accepted payments added up, in cents. Ones with none are left out. */
export async function paidBy(
  tenantId: number,
  column: "bookingId" | "membershipId",
  ids: number[],
) {
  if (ids.length === 0) return new Map<number, number>();
  const rows = await db()
    .select({ id: payments[column], paid: sql<string>`sum(${payments.amount})` })
    .from(payments)
    .where(
      and(
        eq(payments.tenantId, tenantId),
        inArray(payments[column], ids),
        eq(payments.status, "ACCEPTED"),
      ),
    )
    .groupBy(payments[column]);
  return new Map(rows.map((row) => [row.id!, Number(row.paid)]));
}

/** Saves a payment's Receipt Reading once; a second save for the same payment changes nothing. */
/** Returns nothing if the payment already has a reading. */
export async function insertReading(tenantId: number, values: NewReceiptReading) {
  const [reading] = await db()
    .insert(receiptReadings)
    .values({ ...values, tenantId })
    .onConflictDoNothing()
    .returning();
  return reading;
}

export async function hasReading(tenantId: number, paymentId: number) {
  const where = and(
    eq(receiptReadings.tenantId, tenantId),
    eq(receiptReadings.paymentId, paymentId),
  );
  return (await db().$count(receiptReadings, where)) > 0;
}

/** The earliest payment made before `beforeId` that one of these receipt files paid. */
export async function earliestPaidWithFile(tenantId: number, fileIds: number[], beforeId: number) {
  if (fileIds.length === 0) return undefined;
  const [payment] = await db()
    .select({ id: payments.id })
    .from(payments)
    .where(
      and(
        eq(payments.tenantId, tenantId),
        inArray(payments.fileId, fileIds),
        lt(payments.id, beforeId),
      ),
    )
    .orderBy(asc(payments.id))
    .limit(1);
  return payment;
}

/** The earliest payment made before `beforeId` whose receipt was read with this reference. */
export async function earliestReadWithReference(
  tenantId: number,
  reference: string,
  beforeId: number,
) {
  const [payment] = await db()
    .select({ id: payments.id })
    .from(receiptReadings)
    .innerJoin(payments, eq(payments.id, receiptReadings.paymentId))
    .where(
      and(
        eq(receiptReadings.tenantId, tenantId),
        eq(receiptReadings.reference, reference),
        lt(receiptReadings.paymentId, beforeId),
      ),
    )
    .orderBy(asc(receiptReadings.paymentId))
    .limit(1);
  return payment;
}

const duplicates = aliasedTable(payments, "duplicates");

/** Each payment's Receipt Reading, by payment id. Payments not read yet are left out. */
export async function readingsOf(
  tenantId: number,
  paymentIds: number[],
): Promise<Map<number, ReceiptReading>> {
  if (paymentIds.length === 0) return new Map();
  const rows = await db()
    .select({
      reading: receiptReadings,
      duplicateBookingId: duplicates.bookingId,
      duplicateMembershipId: duplicates.membershipId,
    })
    .from(receiptReadings)
    .leftJoin(
      duplicates,
      and(eq(duplicates.tenantId, tenantId), eq(duplicates.id, receiptReadings.duplicateOf)),
    )
    .where(
      and(eq(receiptReadings.tenantId, tenantId), inArray(receiptReadings.paymentId, paymentIds)),
    );
  return new Map(
    rows.map(({ reading: { amount, currency, duplicateOf, ...reading }, ...duplicate }) => [
      reading.paymentId,
      {
        unreadable: reading.unreadable,
        amount: amount === null || currency === null ? null : { amount, currency },
        paidOn: reading.paidOn,
        bank: reading.bank,
        reference: reading.reference,
        amountMatches: reading.amountMatches,
        dateRecent: reading.dateRecent,
        referenceNew: reading.referenceNew,
        duplicateOf:
          duplicateOf === null
            ? null
            : {
                paymentId: duplicateOf,
                bookingId: duplicate.duplicateBookingId,
                membershipId: duplicate.duplicateMembershipId,
              },
      },
    ]),
  );
}

type Window = { startsAt: Date; endsAt: Date };
const localDay = (instant: typeof payments.decidedAt, timeZone: string) =>
  sql<string>`to_char(${instant} at time zone ${timeZone}, 'YYYY-MM-DD')`;

/** SUM-01: accepted money per venue-local day it was decided, kind and currency. */
export function takenPerDay(tenantId: number, venueId: number, timeZone: string, window: Window) {
  const day = localDay(payments.decidedAt, timeZone);
  return (
    db()
      .select({
        date: day,
        kind: payments.kind,
        currency: payments.currency,
        cents: sql<string>`sum(${payments.amount})`.mapWith(Number),
      })
      .from(payments)
      .where(
        and(
          eq(payments.tenantId, tenantId),
          eq(payments.venueId, venueId),
          eq(payments.status, "ACCEPTED"),
          gte(payments.decidedAt, window.startsAt),
          lt(payments.decidedAt, window.endsAt),
        ),
      )
      // By position: the time zone goes in again as a new parameter, so Postgres can't match the day.
      .groupBy(sql`1`, payments.kind, payments.currency)
  );
}

/** SUM-04: transfers sent before the window ends and still waiting, or decided during it. */
export function transfersDuring(
  tenantId: number,
  venueId: number,
  timeZone: string,
  window: Window,
) {
  return db()
    .select({
      status: payments.status,
      createdAt: payments.createdAt,
      decidedAt: payments.decidedAt,
      decidedOn: localDay(payments.decidedAt, timeZone),
      decidedBy: payments.decidedBy,
    })
    .from(payments)
    .where(
      and(
        eq(payments.tenantId, tenantId),
        eq(payments.venueId, venueId),
        eq(payments.kind, "TRANSFER"),
        lt(payments.createdAt, window.endsAt),
        or(eq(payments.status, "PENDING_CHECK"), gte(payments.decidedAt, window.startsAt)),
      ),
    );
}
