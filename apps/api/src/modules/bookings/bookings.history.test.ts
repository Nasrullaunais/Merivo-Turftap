import { beforeAll, describe, expect, it } from "bun:test";

import type { AuthContext } from "../../lib/auth/context";
import { addDays, instantAt, todayIn } from "../../lib/time";
import {
  createTenant,
  historyOf,
  passTimeLimit,
  resourceInput,
  rolledBack,
  type TestTenant,
  uniquePhone,
  venueInput,
} from "../../test/fixtures";
import * as customersService from "../customers/customers.service";
import * as resourcesService from "../venues/resources.service";
import * as venuesService from "../venues/venues.service";
import * as bookingExpiryService from "./booking-expiry.service";
import * as bookingsService from "./bookings.service";
import * as repeatSeriesService from "./repeat-series.service";

const TIME_ZONE = "Asia/Colombo";
const MINUTES_PER_HOUR = 60;
const FIRST_HOUR = 6;
const SERIES_WEEKS = 3;
const openAllWeek = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
  weekday,
  opens: "06:00",
  closes: "23:00",
}));

describe("HIS-01 booking changes are recorded", () => {
  let tenant: TestTenant;
  let venueId: number;
  let resourceId: number;
  let nextHour = FIRST_HOUR;

  beforeAll(async () => {
    tenant = await createTenant();
    venueId = (
      await venuesService.create(tenant.owner.auth, venueInput({ openingHours: openAllWeek }))
    ).id;
    resourceId = (await resourcesService.create(tenant.owner.auth, resourceInput(venueId))).id;
  });

  /** A slot two days ahead, an hour later than the last one. */
  const nextSlot = () =>
    instantAt(addDays(todayIn(TIME_ZONE), 2), nextHour++ * MINUTES_PER_HOUR, TIME_ZONE);

  async function newCustomer(): Promise<AuthContext> {
    const phone = uniquePhone();
    const customer = await customersService.create(tenant.owner.auth, { name: "Nimal", phone });
    return { actor: "customer", tenantId: tenant.id, phone, customerId: customer.id };
  }

  const book = async (customer: AuthContext) =>
    bookingsService.create(customer, { resourceId, startsAt: nextSlot(), slots: 1 });

  it("create_andCancelByTheCustomer_recordTheCustomerAsWhoDidIt", async () => {
    const customer = await newCustomer();
    const booking = await book(customer);
    await bookingsService.update(customer, booking.id, { status: "CANCELLED" });

    const [created, cancelled] = await historyOf("booking", booking.id);
    expect(created).toMatchObject({
      tenantId: tenant.id,
      venueId,
      action: "booking.created",
      actorType: "customer",
      customerId: customer.customerId,
      changes: { status: [null, "AWAITING_PAYMENT"], channel: [null, "PORTAL"] },
    });
    expect(cancelled).toMatchObject({ action: "booking.cancelled", actorType: "customer" });
    expect(cancelled!.changes).toEqual({ status: ["AWAITING_PAYMENT", "CANCELLED"] });
  });

  it("cancelByStaff_recordsTheReason", async () => {
    const booking = await book(await newCustomer());
    await bookingsService.update(tenant.frontDesk.auth, booking.id, {
      status: "CANCELLED",
      cancelReason: "Rain",
    });

    const [, cancelled] = await historyOf("booking", booking.id);
    expect(cancelled).toMatchObject({
      action: "booking.cancelled",
      actorType: "staff",
      userId: tenant.frontDesk.userId,
      reason: "Rain",
    });
    expect(cancelled!.changes).toEqual({
      status: ["AWAITING_PAYMENT", "CANCELLED"],
      cancelReason: [null, "Rain"],
    });
  });

  it("expire_recordsTurfTapAsWhoDidIt", async () => {
    const booking = await book(await newCustomer());
    await passTimeLimit(booking.id);
    await bookingExpiryService.expire(tenant.id, booking.id);

    const [, expired] = await historyOf("booking", booking.id);
    expect(expired).toMatchObject({
      action: "booking.expired",
      actorType: "system",
      userId: null,
      customerId: null,
      changes: { status: ["AWAITING_PAYMENT", "EXPIRED"] },
    });
  });

  it("walkInPaidInCash_recordsTheCustomerTheBookingAndThePayment", async () => {
    const booking = await bookingsService.create(tenant.frontDesk.auth, {
      resourceId,
      startsAt: nextSlot(),
      slots: 1,
      walkIn: { customerName: "Kamal", customerPhone: uniquePhone(), payment: "CASH" },
    });

    expect(await historyOf("customer", booking.customerId)).toMatchObject([
      { action: "customer.created", userId: tenant.frontDesk.userId },
    ]);
    expect(await historyOf("booking", booking.id)).toMatchObject([
      { action: "booking.created", changes: { status: [null, "CONFIRMED"] } },
    ]);
  });

  it("create_thatRollsBack_recordsNothing", async () => {
    const customer = await newCustomer();
    let bookingId = 0;
    await rolledBack(async () => {
      bookingId = (await book(customer)).id;
    });
    expect(await historyOf("booking", bookingId)).toEqual([]);
  });

  it("repeatSeries_createAndCancel_recordTheSeriesAndEachBooking", async () => {
    const series = await repeatSeriesService.create(tenant.manager.auth, {
      resourceId,
      startsAt: nextSlot(),
      slots: 1,
      weeks: SERIES_WEEKS,
      customerName: "Sunil",
      customerPhone: uniquePhone(),
      skipDates: [],
    });
    await repeatSeriesService.update(tenant.manager.auth, series.id, {
      status: "CANCELLED",
      cancelReason: "Team broke up",
    });

    const [created, cancelled] = await historyOf("repeat-series", series.id);
    expect(created).toMatchObject({ action: "repeat-series.created", venueId });
    expect(JSON.stringify(created!.changes)).not.toContain("Sunil");
    expect(cancelled).toMatchObject({
      action: "repeat-series.cancelled",
      reason: "Team broke up",
      changes: { status: ["ACTIVE", "CANCELLED"] },
    });
    const bookings = await bookingsService.list(tenant.manager.auth, {
      filters: { repeatSeriesId: series.id },
      page: { page: 0, size: SERIES_WEEKS, sort: { field: "startsAt", direction: "asc" } },
    });
    for (const booking of bookings.content) {
      expect(await historyOf("booking", booking.id)).toMatchObject([
        { action: "booking.created" },
        {
          action: "booking.cancelled",
          reason: "Team broke up",
          changes: { status: ["CONFIRMED", "CANCELLED"] },
        },
      ]);
    }
    expect(bookings.content).toHaveLength(SERIES_WEEKS);
  });
});
