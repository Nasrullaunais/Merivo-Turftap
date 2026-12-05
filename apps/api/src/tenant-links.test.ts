import { beforeAll, describe, expect, it } from "bun:test";

import { db, pool } from "./lib/db";
import { bookings, repeatSeries } from "./modules/bookings/bookings.tables";
import { customers } from "./modules/customers/customers.tables";
import { files } from "./modules/files/files.tables";
import { checkIns, membershipPlans, memberships } from "./modules/memberships/memberships.tables";
import { payments, receiptReadings } from "./modules/payments/payments.tables";
import { staffVenues } from "./modules/staff/staff.tables";
import {
  blockedTimes,
  closedDates,
  photos,
  priceRules,
  resources,
  venues,
} from "./modules/venues/venues.tables";
import { createTenant, type TestTenant, uniquePhone, venueInput } from "./test/fixtures";

const FOREIGN_KEY_VIOLATION = "23503";
const LKR = "LKR" as const;
const HOUR_MS = 3_600_000;

/** A link between two tables of one tenant: `columns` on the child point at `parentColumns`. */
type Link = {
  name: string;
  child: string;
  columns: string[];
  parent: string;
  parentColumns: string[];
};

type Attempt = "saved" | "refusedByThisLink" | "refusedOtherwise";

const quoted = (name: string) => `"${name.replaceAll('"', '""')}"`;

/** Every foreign key whose parent table holds tenant rows, read from the database itself. */
async function tenantLinks(): Promise<Link[]> {
  const { rows } = await pool.query<Link>(`
    SELECT c.conname AS name, child.relname AS child, parent.relname AS parent,
      ARRAY(SELECT attname FROM unnest(c.conkey) WITH ORDINALITY k(n, i)
        JOIN pg_attribute ON attrelid = c.conrelid AND attnum = k.n ORDER BY k.i)::text[] AS columns,
      ARRAY(SELECT attname FROM unnest(c.confkey) WITH ORDINALITY k(n, i)
        JOIN pg_attribute ON attrelid = c.confrelid AND attnum = k.n ORDER BY k.i)::text[]
        AS "parentColumns"
    FROM pg_constraint c
    JOIN pg_class child ON child.oid = c.conrelid
    JOIN pg_class parent ON parent.oid = c.confrelid
    WHERE c.contype = 'f' AND c.connamespace = 'public'::regnamespace
      AND EXISTS (SELECT 1 FROM pg_attribute
        WHERE attrelid = c.confrelid AND attname = 'tenant_id' AND NOT attisdropped)
    ORDER BY c.conname`);
  return rows;
}

/** Points one child row's link at `values`, then rolls back whatever happened. */
async function tryToPoint(link: Link, childRow: string, set: string[], values: unknown[]) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const targets = set.map(quoted).join(", ");
    const params = values.map((_, i) => `$${i + 1}`).join(", ");
    await client.query(
      `UPDATE ${quoted(link.child)} SET (${targets}) = ROW(${params}) WHERE ctid = $${values.length + 1}::tid`,
      [...values, childRow],
    );
    return "saved" satisfies Attempt;
  } catch (error) {
    const { code, constraint } = error as { code?: string; constraint?: string };
    const byThisLink = code === FOREIGN_KEY_VIOLATION && constraint === link.name;
    return (byThisLink ? "refusedByThisLink" : "refusedOtherwise") satisfies Attempt;
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
}

/** The ctid of every row of `tenantId` in the child table that uses this link. */
async function childRows(link: Link, tenantId: number) {
  const inUse = link.columns.map((column) => `${quoted(column)} IS NOT NULL`).join(" AND ");
  const { rows } = await pool.query<{ row: string }>(
    `SELECT ctid::text AS row FROM ${quoted(link.child)} WHERE tenant_id = $1 AND ${inUse}`,
    [tenantId],
  );
  return rows.map(({ row }) => row);
}

/**
 * Tries every child row against every candidate. Rows that something else refuses (an overlap,
 * a row pointing back at this one) don't count, but at least one attempt must reach this link.
 */
async function attempts(link: Link, tenantId: number, set: string[], candidates: unknown[][]) {
  const seen: Attempt[] = [];
  for (const row of await childRows(link, tenantId)) {
    for (const values of candidates) seen.push(await tryToPoint(link, row, set, values));
  }
  return seen;
}

/** One of every tenant row with links, plus spare rows nothing points at. */
async function fillTenant(tenant: TestTenant, hourOffset: number) {
  const tenantId = tenant.id;
  const insert = async <T extends { id: number }>(rows: Promise<T[]>) => (await rows)[0]!.id;
  const { address, phone, openingHours } = venueInput();
  const venueRow = (name: string) => ({ tenantId, name, address, phone, openingHours });
  const venue = await insert(db().insert(venues).values(venueRow("Main")).returning());
  const otherVenue = await insert(db().insert(venues).values(venueRow("Other")).returning());
  const resourceRow = (name: string) => ({
    tenantId,
    venueId: venue,
    name,
    type: "FUTSAL_COURT" as const,
    slotMinutes: 60,
    longestOnlineMinutes: 60,
    priceAmount: 250_000,
    priceCurrency: LKR,
  });
  const resource = await insert(db().insert(resources).values(resourceRow("Court")).returning());
  await insert(db().insert(resources).values(resourceRow("Spare court")).returning());
  await db().insert(closedDates).values({ tenantId, venueId: venue, date: "2030-01-01" });
  const rule = {
    weekdays: [1],
    startMinute: 1080,
    endMinute: 1200,
    priceAmount: 1,
    priceCurrency: LKR,
  };
  await db()
    .insert(priceRules)
    .values({ tenantId, resourceId: resource, ...rule });
  const startsAt = new Date(Date.UTC(2030, 0, 2) + hourOffset * HOUR_MS);
  const hourAfter = (hours: number) => new Date(startsAt.getTime() + hours * HOUR_MS);
  await db()
    .insert(blockedTimes)
    .values({ tenantId, resourceId: resource, startsAt, endsAt: hourAfter(1) });

  const customerRow = () => ({ tenantId, phone: uniquePhone(), name: "Nimal" });
  const customer = await insert(db().insert(customers).values(customerRow()).returning());
  await insert(db().insert(customers).values(customerRow()).returning());
  const fileRow = (purpose: "PHOTO" | "RECEIPT", customerId: number | null = null) => ({
    tenantId,
    purpose,
    key: `${tenantId}/${purpose}/${crypto.randomUUID()}.jpg`,
    contentType: "image/jpeg",
    sizeBytes: 1,
    customerId,
  });
  const venuePhoto = await insert(db().insert(files).values(fileRow("PHOTO")).returning());
  const resourcePhoto = await insert(db().insert(files).values(fileRow("PHOTO")).returning());
  const receipt = await insert(db().insert(files).values(fileRow("RECEIPT", customer)).returning());
  await db()
    .insert(photos)
    .values([
      { tenantId, venueId: venue, fileId: venuePhoto, position: 0 },
      { tenantId, resourceId: resource, fileId: resourcePhoto, position: 0 },
    ]);

  const price = { priceAmount: 250_000, priceCurrency: LKR };
  const series = await insert(
    db()
      .insert(repeatSeries)
      .values({
        tenantId,
        venueId: venue,
        resourceId: resource,
        customerId: customer,
        firstDate: "2030-01-02",
        startMinute: 0,
        slots: 1,
        weeks: 2,
        status: "ACTIVE",
        seriesPaymentDaysBefore: 3,
        advancePercent: 100,
      })
      .returning(),
  );
  const bookingRow = (hour: number, repeatSeriesId: number | null) => ({
    tenantId,
    venueId: venue,
    resourceId: resource,
    customerId: customer,
    repeatSeriesId,
    startsAt: hourAfter(hour),
    endsAt: hourAfter(hour + 1),
    status: "CONFIRMED" as const,
    channel: "CONSOLE" as const,
    ...price,
    amountDue: 0,
    cancellationCutOffHours: 24,
  });
  const paidBooking = await insert(db().insert(bookings).values(bookingRow(2, series)).returning());
  await insert(db().insert(bookings).values(bookingRow(4, null)).returning());

  const planRow = (name: string) => ({
    tenantId,
    venueId: venue,
    name,
    lengthCount: 1,
    lengthUnit: "MONTHS" as const,
    ...price,
  });
  const plan = await insert(db().insert(membershipPlans).values(planRow("Monthly")).returning());
  await insert(db().insert(membershipPlans).values(planRow("Spare plan")).returning());
  const membershipRow = (startsOn: string) => ({
    tenantId,
    venueId: venue,
    planId: plan,
    customerId: customer,
    startsOn,
    endsOn: startsOn,
    status: "ACTIVE" as const,
    channel: "CONSOLE" as const,
    ...price,
    amountDue: 0,
  });
  const membership = await insert(
    db().insert(memberships).values(membershipRow("2030-01-02")).returning(),
  );
  await insert(db().insert(memberships).values(membershipRow("2030-02-02")).returning());
  await db()
    .insert(checkIns)
    .values({ tenantId, venueId: venue, membershipId: membership, checkedInOn: "2030-01-02" });

  const paymentRow = { tenantId, venueId: venue, kind: "TRANSFER" as const, currency: LKR };
  const bookingPayment = await insert(
    db()
      .insert(payments)
      .values({
        ...paymentRow,
        bookingId: paidBooking,
        fileId: receipt,
        status: "PENDING_CHECK",
        amount: 1,
      })
      .returning(),
  );
  const membershipPayment = await insert(
    db()
      .insert(payments)
      .values({ ...paymentRow, membershipId: membership, status: "ACCEPTED", amount: 1 })
      .returning(),
  );
  await db().insert(receiptReadings).values({
    tenantId,
    paymentId: bookingPayment,
    unreadable: false,
    duplicateOf: membershipPayment,
  });
  await db()
    .insert(staffVenues)
    .values({ tenantId, staffId: tenant.manager.staffId, venueId: venue });
  return { otherVenue };
}

describe("D-118 the database refuses links between tenants", () => {
  let mine: TestTenant;
  let theirs: TestTenant;
  let myOtherVenue: number;
  let links: Link[];

  beforeAll(async () => {
    mine = await createTenant();
    theirs = await createTenant();
    myOtherVenue = (await fillTenant(mine, 0)).otherVenue;
    await fillTenant(theirs, 100);
    links = await tenantLinks();
  });

  it("everyLink_refusesARowOfAnotherTenant", async () => {
    expect(links.length).toBeGreaterThan(0);
    const holes: string[] = [];
    for (const link of links) {
      const set = link.columns.filter((column) => column !== "tenant_id");
      const read = link.parentColumns.filter((column) => column !== "tenant_id");
      const { rows } = await pool.query(
        `SELECT ${read.map(quoted).join(", ")} FROM ${quoted(link.parent)} WHERE tenant_id = $1`,
        [theirs.id],
      );
      const theirRows = rows.map((row) => read.map((column) => row[column]));
      const seen = await attempts(link, mine.id, set, theirRows);
      if (seen.includes("saved") || !seen.includes("refusedByThisLink")) {
        holes.push(`${link.name}: ${[...new Set(seen)].join(", ") || "no rows to try"}`);
      }
    }
    expect(holes).toEqual([]);
  });

  it("venueCopies_refuseAVenueOtherThanTheirParents", async () => {
    const venueChecked = links.filter(
      (link) => link.columns.includes("venue_id") && link.parent !== "venues",
    );
    expect(venueChecked.map((link) => link.name)).toEqual([
      "bookings_resource_fk",
      "check_ins_membership_fk",
      "memberships_plan_fk",
      "payments_booking_fk",
      "payments_membership_fk",
      "repeat_series_resource_fk",
    ]);
    const holes: string[] = [];
    for (const link of venueChecked) {
      const seen = await attempts(link, mine.id, ["venue_id"], [[myOtherVenue]]);
      if (seen.includes("saved") || !seen.includes("refusedByThisLink")) {
        holes.push(`${link.name}: ${[...new Set(seen)].join(", ") || "no rows to try"}`);
      }
    }
    expect(holes).toEqual([]);
  });
});
