// The "Riders" demo tenant for showing TurfTap to venue owners (`bun run demo`).
// Runs on an empty database; bookings are added afterwards through the API (tools/demo/populate.ts).
import { CreateBucketCommand, S3Client } from "@aws-sdk/client-s3";
import {
  DEFAULT_LONGEST_ONLINE_MINUTES,
  membershipLastDay,
  type ResourceType,
} from "@turftap/contract";

import { loadConfig } from "../src/lib/config";

import { closeDb, db } from "../src/lib/db";
import { addDays, instantAt, todayIn, weekdayOf } from "../src/lib/time";
import { bookings } from "../src/modules/bookings/bookings.tables";
import { customers } from "../src/modules/customers/customers.tables";
import { membershipPlans, memberships } from "../src/modules/memberships/memberships.tables";
import { payments } from "../src/modules/payments/payments.tables";
import { tenants, users, whatsappNumbers } from "../src/modules/platform/platform.tables";
import { staff } from "../src/modules/staff/staff.tables";
import { priceRules, resources, venues } from "../src/modules/venues/venues.tables";

const DEMO_SLUG = "riders";
// Long enough that a booking made before the demo is still waiting for payment during it.
const PAYMENT_TIME_LIMIT_MINUTES = 180;
const OWNER_PHONE = "+94770000001";
const FRONT_DESK_PHONE = "+94770000003";
// The chat emulator's business number; n8n's pretend Meta answers for it.
const WHATSAPP_PHONE_NUMBER_ID = "100000000000001";
const WHATSAPP_PHONE = "+94770000500";

const RUPEES = 100;
const lkr = (rupees: number) => ({ priceAmount: rupees * RUPEES, priceCurrency: "LKR" as const });
const everyDay = (opens: string, closes: string) =>
  [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({ weekday, opens, closes }));

const [tenant] = await db().insert(tenants).values({ slug: DEMO_SLUG, name: "Riders" }).returning();
const [owner, frontDesk] = await db()
  .insert(users)
  .values([
    { phone: OWNER_PHONE, name: "Riders Owner" },
    { phone: FRONT_DESK_PHONE, name: "Front Desk" },
  ])
  .returning();
await db()
  .insert(staff)
  .values([
    { tenantId: tenant!.id, userId: owner!.id, name: "Riders Owner", role: "OWNER" },
    { tenantId: tenant!.id, userId: frontDesk!.id, name: "Front Desk", role: "FRONT_DESK" },
  ]);
await db()
  .insert(whatsappNumbers)
  .values({ tenantId: tenant!.id, phoneNumberId: WHATSAPP_PHONE_NUMBER_ID, phone: WHATSAPP_PHONE });

const [arena, cueClub, fitness] = await db()
  .insert(venues)
  .values([
    {
      tenantId: tenant!.id,
      name: "Riders Arena",
      description: "Two floodlit indoor futsal courts with changing rooms and parking",
      address: "120 Havelock Road, Colombo 05",
      phone: "+94112589400",
      openingHours: everyDay("06:00", "24:00"),
      advancePercent: 50,
      paymentTimeLimitMinutes: PAYMENT_TIME_LIMIT_MINUTES,
      bankAccount: {
        bankName: "Bank of Ceylon",
        branch: "Havelock Town",
        accountName: "Riders Sports (Pvt) Ltd",
        accountNumber: "0081 4455 920",
      },
    },
    {
      tenantId: tenant!.id,
      name: "Riders Cue & Paddle",
      description: "Pool and table tennis, open late",
      address: "54 High Level Road, Nugegoda",
      phone: "+94112812300",
      openingHours: everyDay("10:00", "23:00"),
      advancePercent: 100,
      paymentTimeLimitMinutes: PAYMENT_TIME_LIMIT_MINUTES,
      bankAccount: {
        bankName: "Commercial Bank",
        branch: "Nugegoda",
        accountName: "Riders Sports (Pvt) Ltd",
        accountNumber: "8010 552 637",
      },
    },
    {
      tenantId: tenant!.id,
      name: "Riders Fitness",
      description: "Weights, cardio and personal training",
      address: "120 Havelock Road, Colombo 05",
      phone: "+94112589401",
      openingHours: everyDay("05:00", "22:00"),
      hasGym: true,
      bankAccount: {
        bankName: "Bank of Ceylon",
        branch: "Havelock Town",
        accountName: "Riders Sports (Pvt) Ltd",
        accountNumber: "0081 4455 920",
      },
    },
  ])
  .returning();

const resource = (
  venueId: number,
  name: string,
  type: ResourceType,
  slotMinutes: number,
  rupees: number,
) => ({
  tenantId: tenant!.id,
  venueId,
  name,
  type,
  slotMinutes,
  startIntervalMinutes: 30,
  longestOnlineMinutes: DEFAULT_LONGEST_ONLINE_MINUTES[type],
  ...lkr(rupees),
});

const courts = await db()
  .insert(resources)
  .values([
    resource(arena!.id, "Court A", "FUTSAL_COURT", 60, 5000),
    resource(arena!.id, "Court B", "FUTSAL_COURT", 60, 5000),
    resource(cueClub!.id, "Pool Table 1", "POOL_TABLE", 30, 700),
    resource(cueClub!.id, "Pool Table 2", "POOL_TABLE", 30, 700),
    resource(cueClub!.id, "Table Tennis 1", "TABLE_TENNIS_TABLE", 30, 600),
  ])
  .returning();

const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKEND = [6, 7];
const BOOKED_HOURS_AHEAD = 2;
const bookedBefore = (instant: Date) =>
  new Date(instant.getTime() - BOOKED_HOURS_AHEAD * 60 * 60_000);
const toMinute = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const rule = (
  resourceId: number,
  weekdays: number[],
  from: string,
  to: string,
  rupees: number,
) => ({
  tenantId: tenant!.id,
  resourceId,
  weekdays,
  startMinute: toMinute(from),
  endMinute: toMinute(to),
  ...lkr(rupees),
});
const [courtA, courtB, pool1, pool2] = courts;
await db()
  .insert(priceRules)
  .values([
    ...[courtA!, courtB!].flatMap((court) => [
      rule(court.id, WEEKDAYS, "18:00", "24:00", 7000),
      rule(court.id, WEEKEND, "08:00", "24:00", 7000),
    ]),
    ...[pool1!, pool2!].map((table) => rule(table.id, [5, 6], "18:00", "23:00", 900)),
  ]);

const plans = await db()
  .insert(membershipPlans)
  .values(
    [
      { name: "Monthly", lengthCount: 1, lengthUnit: "MONTHS" as const, ...lkr(7500) },
      { name: "Quarterly", lengthCount: 3, lengthUnit: "MONTHS" as const, ...lkr(20000) },
      { name: "10-day pass", lengthCount: 10, lengthUnit: "DAYS" as const, ...lkr(3000) },
    ].map((plan) => ({ ...plan, tenantId: tenant!.id, venueId: fitness!.id })),
  )
  .returning();
const planNamed = (name: string) => plans.find((plan) => plan.name === name)!;

// One gym member for each thing the check-in desk can show: active, unpaid, not started, ended.
const today = todayIn("Asia/Colombo");
const members = [
  { phone: "+94771450011", name: "Kasun Jayawardena", plan: "Monthly", startsIn: -10, paid: true },
  { phone: "+94771450012", name: "Nimali Silva", plan: "Monthly", startsIn: -3, paid: false },
  { phone: "+94771450013", name: "Tharindu Bandara", plan: "10-day pass", startsIn: 5, paid: true },
  { phone: "+94771450014", name: "Ruwan Fernando", plan: "Quarterly", startsIn: -95, paid: true },
  { phone: "+94771450015", name: "Dilani Perera", plan: "Quarterly", startsIn: -20, paid: true },
];
for (const member of members) {
  const [customer] = await db()
    .insert(customers)
    .values({ tenantId: tenant!.id, phone: member.phone, name: member.name })
    .returning();
  const plan = planNamed(member.plan);
  const startsOn = addDays(today, member.startsIn);
  const [membership] = await db()
    .insert(memberships)
    .values({
      tenantId: tenant!.id,
      venueId: fitness!.id,
      planId: plan.id,
      customerId: customer!.id,
      startsOn,
      endsOn: membershipLastDay(startsOn, plan.lengthCount, plan.lengthUnit),
      status: "ACTIVE",
      priceAmount: plan.priceAmount,
      priceCurrency: plan.priceCurrency,
      channel: "CONSOLE",
      amountDue: 0,
      createdBy: owner!.id,
    })
    .returning();
  if (member.paid)
    await db().insert(payments).values({
      tenantId: tenant!.id,
      venueId: fitness!.id,
      membershipId: membership!.id,
      kind: "CASH",
      status: "ACCEPTED",
      amount: plan.priceAmount,
      currency: plan.priceCurrency,
      createdBy: owner!.id,
    });
}

// The past week, so the calendar looks lived in. The API only books future times, so these go in
// directly, shaped like the API's own walk-ins: confirmed and paid in cash at the desk.
const PAST_DAYS = 6;
const CANCELLATION_CUT_OFF_HOURS = 6;
const PEAK_FROM_MINUTE = 18 * 60;
const regulars = [
  ["Colombo Strikers", "+94771460002"],
  ["Ishara Gunasekara", "+94771460003"],
  ["Chamari Rathnayake", "+94771460005"],
  ["Office Five-a-side", "+94771460006"],
  ["Morning Kickers", "+94771460007"],
  ["Ayesha Karunaratne", "+94771460008"],
  ["Royal Old Boys", "+94771460014"],
  ["Nuwan Pradeep", "+94771460016"],
] as const;
const regularIds = (
  await db()
    .insert(customers)
    .values(regulars.map(([name, phone]) => ({ tenantId: tenant!.id, name, phone })))
    .returning()
).map((customer) => customer.id);
// [court, start time] booked on each past day; the customer rotates through the regulars.
const pastSlots: [typeof courtA, string][] = [
  [courtA, "07:00"],
  [courtB, "10:00"],
  [courtA, "16:00"],
  [courtB, "17:00"],
  [courtA, "18:00"],
  [courtB, "19:00"],
  [courtA, "20:00"],
  [courtB, "21:00"],
];
const courtRupees = (date: string, minute: number) =>
  WEEKEND.includes(weekdayOf(date)) || minute >= PEAK_FROM_MINUTE ? 7000 : 5000;
let turn = 0;
for (let daysAgo = PAST_DAYS; daysAgo >= 1; daysAgo--) {
  const date = addDays(today, -daysAgo);
  // Leave a gap or two each day, as a real venue has.
  for (const [i, [court, time]] of pastSlots.entries()) {
    if ((i + daysAgo) % 4 === 0) continue;
    const minute = toMinute(time);
    const startsAt = instantAt(date, minute, "Asia/Colombo");
    const price = lkr(courtRupees(date, minute));
    const [booking] = await db()
      .insert(bookings)
      .values({
        tenantId: tenant!.id,
        venueId: arena!.id,
        resourceId: court!.id,
        customerId: regularIds[turn++ % regularIds.length]!,
        startsAt,
        endsAt: new Date(startsAt.getTime() + court!.slotMinutes * 60_000),
        status: "CONFIRMED",
        channel: "CONSOLE",
        ...price,
        amountDue: 0,
        cancellationCutOffHours: CANCELLATION_CUT_OFF_HOURS,
        createdAt: bookedBefore(startsAt),
      })
      .returning();
    await db().insert(payments).values({
      tenantId: tenant!.id,
      venueId: arena!.id,
      bookingId: booking!.id,
      kind: "CASH",
      status: "ACCEPTED",
      amount: price.priceAmount,
      currency: price.priceCurrency,
      createdBy: frontDesk!.id,
    });
  }
}

// Receipts are kept in local file storage, so they survive a restart of the API.
const { storage } = loadConfig();
if (storage.kind === "s3") {
  const client = new S3Client({ ...storage, forcePathStyle: true, credentials: storage });
  await client.send(new CreateBucketCommand({ Bucket: storage.bucket })).catch(() => undefined);
}

console.log(`Seeded tenant "${DEMO_SLUG}" (Riders)`);
await closeDb();
