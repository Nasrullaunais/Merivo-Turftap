import { beforeAll, describe, expect, it } from "bun:test";

import { minuteOfDay, type ResourceType } from "@turftap/contract";
import { sql } from "drizzle-orm";

import type { AuthContext } from "../../lib/auth/context";
import { db } from "../../lib/db";
import { addDays, instantAt, todayIn, weekdayOf } from "../../lib/time";
import {
  createTenant,
  historyOf,
  priceRuleInput,
  queuedMessagesFor,
  resourceInput,
  type TestTenant,
  uniquePhone,
  venueInput,
} from "../../test/fixtures";
import * as customersService from "../customers/customers.service";
import * as paymentsService from "../payments/payments.service";
import * as priceRulesService from "../venues/price-rules.service";
import * as resourcesService from "../venues/resources.service";
import * as venuesService from "../venues/venues.service";
import * as availabilityService from "./availability.service";
import * as bookingReminderService from "./booking-reminder.service";
import * as bookingsRepository from "./bookings.repository";
import * as bookingsService from "./bookings.service";
import * as repeatSeriesService from "./repeat-series.service";

const TIME_ZONE = "Asia/Colombo";
const ALL_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];
const SERIES_WEEKS = 3;

const date = addDays(todayIn(TIME_ZONE), 2);
const at = (time: string, on = date) => instantAt(on, minuteOfDay(time), TIME_ZONE);
const rupees = (amount: number) => ({ amount: amount * 100, currency: "LKR" as const });

const reminderJobsFor = async (bookingId: number) => {
  const { rows } = await db().execute(
    sql`select data->>'startsAt' as starts_at from pgboss.job where name = 'booking-reminder' and (data->>'bookingId')::int = ${bookingId}`,
  );
  return rows.map((row) => row.starts_at as string);
};

/** Bookings can't be made in the past, so a booking is made ahead and its time moved back. */
const putInThePast = (bookingId: number, startHoursAgo: number, endHoursAgo: number) =>
  db().execute(
    sql`update bookings set starts_at = now() - make_interval(hours => ${startHoursAgo}), ends_at = now() - make_interval(hours => ${endHoursAgo}) where id = ${bookingId}`,
  );

describe("BKG-11 move a booking", () => {
  let tenant: TestTenant;
  const owner = () => tenant.owner.auth;
  const manager = () => tenant.manager.auth;
  const frontDesk = () => tenant.frontDesk.auth;

  beforeAll(async () => {
    tenant = await createTenant();
  });

  /** A venue open 06:00 to 23:00 with two futsal courts and a pool table, LKR 2,000 an hour. */
  async function setUp(venue: Parameters<typeof venueInput>[0] = {}) {
    const openingHours = ALL_WEEKDAYS.map((weekday) => ({
      weekday,
      opens: "06:00",
      closes: "23:00",
    }));
    const { id: venueId } = await venuesService.create(
      owner(),
      venueInput({ openingHours, ...venue }),
    );
    const add = (name: string, type: ResourceType = "FUTSAL_COURT") =>
      resourcesService.create(
        owner(),
        resourceInput(venueId, { name, type, slotMinutes: 60, price: rupees(2_000) }),
      );
    return {
      venueId,
      court: (await add("Court 1")).id,
      otherCourt: (await add("Court 2")).id,
      table: (await add("Table 1", "POOL_TABLE")).id,
    };
  }

  const walkIn = (resourceId: number, time: string, payment: "CASH" | "PAY_LATER", slots = 2) =>
    bookingsService.create(frontDesk(), {
      resourceId,
      startsAt: at(time),
      slots,
      walkIn: { customerName: "Kasun Silva", customerPhone: uniquePhone(), payment },
    });

  async function newCustomer(): Promise<AuthContext & { customerId: number }> {
    const phone = uniquePhone();
    const customer = await customersService.create(owner(), { name: "Nimal", phone });
    return { actor: "customer", tenantId: tenant.id, phone, customerId: customer.id };
  }

  const move = (auth: AuthContext, id: number, resourceId: number, time: string) =>
    bookingsService.update(auth, id, { resourceId, startsAt: at(time) });

  it("move_toAFreeTime_keepsItsLengthAndFreesTheOldTime", async () => {
    const { court } = await setUp();
    const booking = await walkIn(court, "10:00", "PAY_LATER");

    expect(await move(frontDesk(), booking.id, court, "15:00")).toMatchObject({
      id: booking.id,
      resourceId: court,
      startsAt: at("15:00"),
      endsAt: at("17:00"),
      status: "CONFIRMED",
    });
    expect(await walkIn(court, "10:00", "PAY_LATER")).toMatchObject({ startsAt: at("10:00") });
  });

  it("move_overlappingItsOwnTime_isAllowed", async () => {
    const { court } = await setUp();
    const booking = await walkIn(court, "18:00", "PAY_LATER");
    expect(await move(frontDesk(), booking.id, court, "19:00")).toMatchObject({
      startsAt: at("19:00"),
      endsAt: at("21:00"),
    });
  });

  it("move_ontoAnotherBooking_isToldItIsTakenAndStaysPut", async () => {
    const { court } = await setUp();
    const booking = await walkIn(court, "10:00", "PAY_LATER");
    await walkIn(court, "16:00", "PAY_LATER", 1);

    await expect(move(frontDesk(), booking.id, court, "15:00")).rejects.toMatchObject({
      code: "tt_bkg_002",
    });
    expect((await bookingsService.get(frontDesk(), booking.id)).startsAt).toEqual(at("10:00"));
  });

  it("move_toAnotherCourt_isAllowed_butNotToATableOrAnotherVenue", async () => {
    const { court, otherCourt, table } = await setUp();
    const elsewhere = await setUp();
    const booking = await walkIn(court, "10:00", "PAY_LATER");

    for (const resourceId of [table, elsewhere.court])
      await expect(move(frontDesk(), booking.id, resourceId, "10:00")).rejects.toMatchObject({
        code: "tt_bkg_015",
      });
    expect(await move(frontDesk(), booking.id, otherCourt, "10:00")).toMatchObject({
      resourceId: otherCourt,
      startsAt: at("10:00"),
    });
  });

  it("move_outsideOpeningHours_isRefused", async () => {
    const { court } = await setUp();
    const booking = await walkIn(court, "10:00", "PAY_LATER");
    await expect(move(frontDesk(), booking.id, court, "22:00")).rejects.toMatchObject({
      code: "tt_bkg_004",
    });
  });

  it("move_toAPricierTime_addsTheDifferenceToTheBalance", async () => {
    const { court } = await setUp();
    await priceRulesService.create(
      owner(),
      priceRuleInput(court, {
        weekdays: [weekdayOf(date)],
        startTime: "18:00",
        endTime: "22:00",
        price: rupees(3_000),
      }),
    );
    const booking = await walkIn(court, "10:00", "CASH");
    expect(booking.balance).toEqual(rupees(0));

    expect(await move(frontDesk(), booking.id, court, "18:00")).toMatchObject({
      price: rupees(6_000),
      paid: rupees(4_000),
      balance: rupees(2_000),
    });
  });

  it("move_toACheaperTime_leavesPaidTooMuch_whichOnlyAManagerOrOwnerRefunds", async () => {
    const { court } = await setUp();
    await priceRulesService.create(
      owner(),
      priceRuleInput(court, {
        weekdays: [weekdayOf(date)],
        startTime: "18:00",
        endTime: "22:00",
        price: rupees(3_000),
      }),
    );
    const booking = await walkIn(court, "18:00", "CASH");
    const moved = await move(frontDesk(), booking.id, court, "10:00");
    expect(moved).toMatchObject({ price: rupees(4_000), balance: rupees(-2_000) });

    const refund = (auth: AuthContext, amount: number) =>
      paymentsService.create(auth, {
        bookingId: booking.id,
        kind: "REFUND",
        amount: rupees(amount),
        note: "Paid back by bank transfer",
      });
    await expect(refund(frontDesk(), 2_000)).rejects.toMatchObject({ code: "tt_pay_007" });
    await expect(refund(manager(), 2_500)).rejects.toMatchObject({ code: "tt_pay_014" });
    await refund(manager(), 2_000);
    expect(await bookingsService.get(owner(), booking.id)).toMatchObject({
      paid: rupees(4_000),
      balance: rupees(0),
    });
    await expect(refund(owner(), 100)).rejects.toMatchObject({ code: "tt_pay_005" });
  });

  it("move_waitingForPayment_worksOutTheAmountDueAgain", async () => {
    const { court } = await setUp({ advancePercent: 50 });
    await priceRulesService.create(
      owner(),
      priceRuleInput(court, {
        weekdays: [weekdayOf(date)],
        startTime: "18:00",
        endTime: "22:00",
        price: rupees(3_000),
      }),
    );
    const booking = await bookingsService.create(await newCustomer(), {
      resourceId: court,
      startsAt: at("10:00"),
      slots: 1,
    });
    expect(booking).toMatchObject({ status: "AWAITING_PAYMENT", amountDue: rupees(1_000) });

    expect(await move(frontDesk(), booking.id, court, "18:00")).toMatchObject({
      status: "AWAITING_PAYMENT",
      price: rupees(3_000),
      amountDue: rupees(1_500),
      expiresAt: booking.expiresAt,
    });
  });

  it("move_refusesABookingThatStartedOrNoLongerHoldsItsTime", async () => {
    const { court } = await setUp();
    const started = await walkIn(court, "10:00", "PAY_LATER");
    await putInThePast(started.id, 1, -1);
    const cancelled = await walkIn(court, "14:00", "PAY_LATER");
    await bookingsService.update(frontDesk(), cancelled.id, {
      status: "CANCELLED",
      cancelReason: "Rain",
    });

    for (const id of [started.id, cancelled.id])
      await expect(move(frontDesk(), id, court, "18:00")).rejects.toMatchObject({
        code: "tt_bkg_014",
      });
  });

  it("move_whileAReceiptWaitsForACheck_isRefused", async () => {
    const { court } = await setUp();
    const booking = await bookingsService.create(await newCustomer(), {
      resourceId: court,
      startsAt: at("10:00"),
      slots: 1,
    });
    await bookingsRepository.setStatus(tenant.id, booking.id, "AWAITING_PAYMENT", "AWAITING_CHECK");
    await expect(move(frontDesk(), booking.id, court, "12:00")).rejects.toMatchObject({
      code: "tt_bkg_014",
    });
  });

  it("move_byTheCustomerOrTheAssistant_isRefused", async () => {
    const { court } = await setUp({ payAtVenue: true });
    const customer = await newCustomer();
    const booking = await bookingsService.create(customer, {
      resourceId: court,
      startsAt: at("10:00"),
      slots: 1,
    });
    for (const auth of [customer, { ...customer, actor: "assistant" as const }])
      await expect(move(auth, booking.id, court, "12:00")).rejects.toMatchObject({
        code: "tt_htt_403",
      });
  });

  it("move_isRecordedInHistory_andTheCustomerGetsNoMessage", async () => {
    const { court, otherCourt } = await setUp({ payAtVenue: true });
    const customer = await newCustomer();
    const booking = await bookingsService.create(customer, {
      resourceId: court,
      startsAt: at("10:00"),
      slots: 1,
    });
    await move(frontDesk(), booking.id, otherCourt, "12:00");

    const moved = (await historyOf("booking", booking.id)).find(
      (entry) => entry.action === "booking.moved",
    );
    expect(moved).toMatchObject({
      userId: tenant.frontDesk.userId,
      changes: {
        resourceId: [court, otherCourt],
        startsAt: [at("10:00").toISOString(), at("12:00").toISOString()],
        endsAt: [at("11:00").toISOString(), at("13:00").toISOString()],
      },
    });
    expect(await queuedMessagesFor(customer.customerId)).toEqual([]);
  });

  it("move_theReminderGoesOutForTheNewTimeOnly", async () => {
    const { court } = await setUp({ payAtVenue: true });
    const customer = await newCustomer();
    const booking = await bookingsService.create(customer, {
      resourceId: court,
      startsAt: at("10:00"),
      slots: 1,
    });
    await move(frontDesk(), booking.id, court, "15:00");
    expect(await reminderJobsFor(booking.id)).toEqual([
      at("10:00").toISOString(),
      at("15:00").toISOString(),
    ]);

    await bookingReminderService.remind(tenant.id, booking.id, at("10:00").toISOString());
    expect(await queuedMessagesFor(customer.customerId)).toEqual([]);
    await bookingReminderService.remind(tenant.id, booking.id, at("15:00").toISOString());
    expect(await queuedMessagesFor(customer.customerId)).toEqual([
      expect.objectContaining({ template: "booking_reminder" }),
    ]);
  });

  it("move_oneBookingOfASeries_movesOnItsOwn", async () => {
    const { court } = await setUp();
    const series = await repeatSeriesService.create(frontDesk(), {
      resourceId: court,
      startsAt: at("10:00"),
      slots: 1,
      weeks: SERIES_WEEKS,
      customerName: "Kasun Silva",
      customerPhone: uniquePhone(),
      skipDates: [],
    });
    const seriesBookings = async () =>
      (
        await bookingsService.list(frontDesk(), {
          filters: { repeatSeriesId: series.id },
          page: { page: 0, size: SERIES_WEEKS, sort: { field: "startsAt", direction: "asc" } },
        })
      ).content;
    const [first, ...rest] = await seriesBookings();

    await move(frontDesk(), first!.id, court, "15:00");
    expect(await seriesBookings()).toEqual([
      expect.objectContaining({ id: first!.id, startsAt: at("15:00"), repeatSeriesId: series.id }),
      ...rest.map((booking) => expect.objectContaining({ startsAt: booking.startsAt })),
    ]);
    expect(await repeatSeriesService.get(frontDesk(), series.id)).toMatchObject({
      status: "ACTIVE",
    });
  });

  it("availability_movingBookingId_countsTheBookingsOwnTimeAsFree_forStaffOnly", async () => {
    const { court } = await setUp();
    const booking = await walkIn(court, "18:00", "PAY_LATER");
    const freeAtSeven = async (auth: AuthContext) => {
      const { content } = await availabilityService.list(auth, {
        filters: {
          date,
          resourceId: court,
          slots: 2,
          from: "19:00",
          to: "19:30",
          movingBookingId: booking.id,
        },
        page: { page: 0, size: 10, sort: { field: "startsAt", direction: "asc" } },
      });
      return content[0]?.free;
    };
    expect(await freeAtSeven(frontDesk())).toBe(true);
    expect(await freeAtSeven(tenant.publicAuth)).toBe(false);
  });
});

describe("BKG-07 cancel a booking that has ended (D-116)", () => {
  let tenant: TestTenant;

  beforeAll(async () => {
    tenant = await createTenant();
  });

  it("cancel_afterTheBookingEnded_onlyTheOwnerMay", async () => {
    const openingHours = ALL_WEEKDAYS.map((weekday) => ({
      weekday,
      opens: "06:00",
      closes: "23:00",
    }));
    const { id: venueId } = await venuesService.create(
      tenant.owner.auth,
      venueInput({ openingHours }),
    );
    const { id: resourceId } = await resourcesService.create(
      tenant.owner.auth,
      resourceInput(venueId),
    );
    const booking = await bookingsService.create(tenant.frontDesk.auth, {
      resourceId,
      startsAt: at("10:00"),
      slots: 1,
      walkIn: { customerName: "Kasun Silva", customerPhone: uniquePhone(), payment: "PAY_LATER" },
    });
    await putInThePast(booking.id, 3, 2);
    const cancel = (auth: AuthContext) =>
      bookingsService.update(auth, booking.id, { status: "CANCELLED", cancelReason: "Wrong day" });

    for (const auth of [tenant.frontDesk.auth, tenant.manager.auth])
      await expect(cancel(auth)).rejects.toMatchObject({ status: 403, code: "tt_bkg_016" });
    expect(await cancel(tenant.owner.auth)).toMatchObject({ status: "CANCELLED" });
  });
});
