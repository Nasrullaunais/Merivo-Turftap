import { beforeAll, describe, expect, it } from "bun:test";

import type { SummaryFilters } from "@turftap/contract";

import { addDays, instantAt, todayIn } from "../../lib/time";
import {
  asAssistant,
  asCustomer,
  asStaff,
  call,
  createTenant,
  gymInput,
  imageBytes,
  moveMembershipDays,
  movePaymentTimes,
  planInput,
  resourceInput,
  type TestTenant,
  uniquePhone,
  uploadForm,
  venueInput,
} from "../../test/fixtures";
import * as summariesService from "./summaries.service";

const TIME_ZONE = "Asia/Colombo";
const MINUTES_PER_HOUR = 60;
const MS_PER_MINUTE = 60 * 1000;
const PRICE_CENTS = 250_000;
const OPEN_MINUTES = 17 * MINUTES_PER_HOUR;
const openAllWeek = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
  weekday,
  opens: "06:00",
  closes: "23:00",
}));
const lkr = (amount: number) => ({ amount, currency: "LKR" as const });

let tenant: TestTenant;
const today = () => todayIn(TIME_ZONE);
const at = (date: string, hour: number, minute = 0) =>
  instantAt(date, hour * MINUTES_PER_HOUR + minute, TIME_ZONE);

beforeAll(async () => {
  tenant = await createTenant();
});

async function newVenue(input = venueInput({ openingHours: openAllWeek })) {
  const as = asStaff(tenant);
  const venueId = (await call("POST", "/v1/venues", as, input)).body.data.id as number;
  const resourceId = (await call("POST", "/v1/resources", as, resourceInput(venueId))).body.data
    .id as number;
  return { venueId, resourceId };
}

async function walkIn(
  resourceId: number,
  startsAt: Date,
  payment: "CASH" | "PAY_LATER",
  slots = 1,
) {
  const reply = await call("POST", "/v1/bookings", asStaff(tenant, tenant.frontDesk), {
    resourceId,
    startsAt: startsAt.toISOString(),
    slots,
    walkIn: { customerName: "Kamala", customerPhone: uniquePhone(), payment },
  });
  expect(reply.status).toBe(201);
  return reply.body.data.id as number;
}

async function paymentsOf(bookingId: number) {
  const reply = await call("GET", `/v1/payments?bookingId=${bookingId}`, asStaff(tenant));
  return reply.body.data.content as { id: number; kind: string }[];
}

/** A customer books online and sends a Transfer Receipt; returns the payment's id. */
async function sendReceipt(resourceId: number, startsAt: Date) {
  const phone = uniquePhone();
  const as = asCustomer(tenant, phone);
  await call("POST", "/v1/customers", as, { name: "Nimal", phone });
  const booking = await call("POST", "/v1/bookings", as, { resourceId, startsAt });
  const file = await call("POST", "/v1/files", as, uploadForm(imageBytes(), "RECEIPT"));
  const payment = await call("POST", "/v1/payments", as, {
    kind: "TRANSFER",
    bookingId: booking.body.data.id,
    fileId: file.body.data.id,
  });
  expect(payment.status).toBe(201);
  return payment.body.data.id as number;
}

const check = (paymentId: number, status: "ACCEPTED" | "REJECTED") =>
  call("PATCH", `/v1/payments/${paymentId}`, asStaff(tenant, tenant.manager), {
    status,
    rejectReason: status === "REJECTED" ? "Wrong amount" : undefined,
  });

async function summaries(
  filters: Partial<SummaryFilters> & Pick<SummaryFilters, "measures">,
  auth = tenant.owner.auth,
) {
  const page = {
    page: 0,
    size: 100,
    sort: { field: "period" as const, direction: "asc" as const },
  };
  const query = { from: today(), to: today(), groupBy: [], ...filters };
  return (await summariesService.list(auth, { filters: query, page })).content;
}

describe("SUM-01 money taken", () => {
  it("moneyTaken_byKind_countsCashAndRefundsNegative", async () => {
    const { venueId, resourceId } = await newVenue();
    await walkIn(resourceId, at(addDays(today(), 2), 10), "CASH");
    const refunded = await walkIn(resourceId, at(addDays(today(), 2), 12), "CASH");
    await call("PATCH", `/v1/bookings/${refunded}`, asStaff(tenant), {
      status: "CANCELLED",
      cancelReason: "Rain",
    });
    await call("POST", "/v1/payments", asStaff(tenant), {
      bookingId: refunded,
      kind: "REFUND",
      amount: lkr(100_000),
    });

    const rows = await summaries({ measures: ["moneyTaken"], groupBy: ["kind"], venueId });

    expect(rows).toEqual([
      { measure: "moneyTaken", kind: "CASH", amount: lkr(2 * PRICE_CENTS) },
      { measure: "moneyTaken", kind: "REFUND", amount: lkr(-100_000) },
    ]);
    const [total] = await summaries({ measures: ["moneyTaken"], venueId });
    expect(total).toEqual({ measure: "moneyTaken", amount: lkr(2 * PRICE_CENTS - 100_000) });
  });

  it("moneyTaken_countsOnTheVenueDayItWasDecided_evenNearMidnight", async () => {
    const { venueId, resourceId } = await newVenue();
    const day = addDays(today(), -5);
    const [late, early] = [
      await walkIn(resourceId, at(addDays(today(), 2), 10), "CASH"),
      await walkIn(resourceId, at(addDays(today(), 2), 12), "CASH"),
    ];
    // 23:30 in Colombo is still that day; 00:30 is the same day, though UTC calls it the day before.
    await movePaymentTimes((await paymentsOf(late))[0]!.id, { decidedAt: at(day, 23, 30) });
    await movePaymentTimes((await paymentsOf(early))[0]!.id, { decidedAt: at(day, 0, 30) });

    const rows = await summaries({
      measures: ["moneyTaken"],
      groupBy: ["day"],
      venueId,
      from: addDays(day, -1),
      to: addDays(day, 1),
    });

    expect(rows).toEqual([{ measure: "moneyTaken", period: day, amount: lkr(2 * PRICE_CENTS) }]);
  });

  it("moneyTaken_transfers_countWhenAcceptedNotWhenSentOrRejected", async () => {
    const { venueId, resourceId } = await newVenue();
    const accepted = await sendReceipt(resourceId, at(addDays(today(), 2), 10));
    const rejected = await sendReceipt(resourceId, at(addDays(today(), 2), 12));
    await sendReceipt(resourceId, at(addDays(today(), 2), 14));
    await check(accepted, "ACCEPTED");
    await check(rejected, "REJECTED");
    await movePaymentTimes(accepted, { createdAt: at(addDays(today(), -3), 9) });

    const rows = await summaries({
      measures: ["moneyTaken"],
      groupBy: ["day", "kind"],
      venueId,
      from: addDays(today(), -3),
    });

    const { amount } = (await call("GET", `/v1/payments/${accepted}`, asStaff(tenant))).body.data;
    expect(amount.amount).toBeGreaterThan(0);
    expect(rows).toEqual([{ measure: "moneyTaken", period: today(), kind: "TRANSFER", amount }]);
  });
});

describe("SUM-02 bookings and how full", () => {
  it("bookings_countOnTheDayPlayed_byStatus", async () => {
    const { venueId, resourceId } = await newVenue();
    const [first, second] = [addDays(today(), 2), addDays(today(), 3)];
    await walkIn(resourceId, at(first, 10), "CASH");
    const cancelled = await walkIn(resourceId, at(first, 12), "PAY_LATER");
    await walkIn(resourceId, at(second, 10), "PAY_LATER");
    await call("PATCH", `/v1/bookings/${cancelled}`, asStaff(tenant), {
      status: "CANCELLED",
      cancelReason: "Rain",
    });

    const rows = await summaries({
      measures: ["bookings"],
      groupBy: ["day", "status"],
      venueId,
      to: second,
    });

    expect(rows).toEqual([
      { measure: "bookings", period: first, status: "CANCELLED", count: 1 },
      { measure: "bookings", period: first, status: "CONFIRMED", count: 1 },
      { measure: "bookings", period: second, status: "CONFIRMED", count: 1 },
    ]);
  });

  it("fill_isHeldTimeOverOpeningHoursLessClosedDatesAndBlockedTimes", async () => {
    const { venueId, resourceId } = await newVenue();
    const [open, closed] = [addDays(today(), 2), addDays(today(), 3)];
    await call("POST", "/v1/closed-dates", asStaff(tenant), { venueId, date: closed });
    await call("POST", "/v1/blocked-times", asStaff(tenant), {
      resourceId,
      startsAt: at(open, 6).toISOString(),
      endsAt: at(open, 8).toISOString(),
    });
    await walkIn(resourceId, at(open, 18), "PAY_LATER", 2);

    const rows = await summaries({
      measures: ["fill"],
      groupBy: ["day", "resource"],
      venueId,
      from: open,
      to: closed,
    });

    expect(rows).toEqual([
      {
        measure: "fill",
        period: open,
        resourceId,
        sellableMinutes: OPEN_MINUTES - 2 * MINUTES_PER_HOUR,
        heldMinutes: 2 * MINUTES_PER_HOUR,
      },
    ]);
  });

  it("fill_acrossMidnight_countsEachPartOnItsOwnDate", async () => {
    const lateNight = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
      weekday,
      opens: "18:00",
      closes: "02:00",
    }));
    const { venueId, resourceId } = await newVenue(venueInput({ openingHours: lateNight }));
    const [first, second] = [addDays(today(), 2), addDays(today(), 3)];
    await walkIn(resourceId, at(first, 23), "PAY_LATER", 2);

    const rows = await summaries({
      measures: ["fill"],
      groupBy: ["day"],
      venueId,
      from: first,
      to: second,
    });

    const eachNight = 8 * MINUTES_PER_HOUR;
    expect(rows).toEqual([
      { measure: "fill", period: first, sellableMinutes: eachNight, heldMinutes: 60 },
      { measure: "fill", period: second, sellableMinutes: eachNight, heldMinutes: 60 },
    ]);
  });

  it("fill_byWeek_addsUpTheDaysFromMonday", async () => {
    const { venueId } = await newVenue();
    const monday = "2026-11-30";

    const rows = await summaries({
      measures: ["fill"],
      groupBy: ["week"],
      venueId,
      from: "2026-12-02",
      to: "2026-12-08",
    });

    expect(rows).toEqual([
      { measure: "fill", period: monday, sellableMinutes: 5 * OPEN_MINUTES, heldMinutes: 0 },
      {
        measure: "fill",
        period: addDays(monday, 7),
        sellableMinutes: 2 * OPEN_MINUTES,
        heldMinutes: 0,
      },
    ]);
  });
});

describe("SUM-03 memberships", () => {
  async function newPlan() {
    const as = asStaff(tenant);
    const venueId = (await call("POST", "/v1/venues", as, gymInput({ openingHours: openAllWeek })))
      .body.data.id as number;
    const plan = await call("POST", "/v1/membership-plans", as, planInput(venueId));
    return { venueId, planId: plan.body.data.id as number };
  }

  async function sell(planId: number, startsOn: string, endsOn: string, phone = uniquePhone()) {
    const reply = await call("POST", "/v1/memberships", asStaff(tenant, tenant.frontDesk), {
      planId,
      startsOn: startsOn > today() ? startsOn : undefined,
      walkIn: { customerName: "Nimal", customerPhone: phone, payment: "CASH" },
    });
    expect(reply.status).toBe(201);
    await moveMembershipDays(reply.body.data.id, startsOn, endsOn);
  }

  it("memberships_byMonth_countActiveAtEachMonthEnd_andStarts", async () => {
    const { venueId, planId } = await newPlan();
    const thisMonth = `${today().slice(0, 7)}-01`;
    const lastMonth = `${addDays(thisMonth, -1).slice(0, 7)}-01`;
    await sell(planId, lastMonth, addDays(today(), 20));
    await sell(planId, addDays(lastMonth, 1), addDays(lastMonth, 9));
    await sell(planId, thisMonth, addDays(today(), 3));

    const rows = await summaries({
      measures: ["memberships"],
      groupBy: ["month"],
      venueId,
      from: lastMonth,
      to: addDays(thisMonth, 40),
    });

    expect(rows).toEqual([
      {
        measure: "memberships",
        period: lastMonth,
        active: 1,
        endingSoon: 0,
        started: 2,
        renewed: 0,
      },
      {
        measure: "memberships",
        period: thisMonth,
        active: 2,
        endingSoon: 1,
        started: 1,
        renewed: 0,
      },
    ]);
  });

  it("memberships_inAPeriodStillRunning_areCountedAsOfToday", async () => {
    const { venueId, planId } = await newPlan();
    await sell(planId, addDays(today(), -10), addDays(today(), 2));

    const [row] = await summaries({
      measures: ["memberships"],
      venueId,
      from: addDays(today(), -3),
      to: addDays(today(), 10),
    });

    expect(row).toEqual({
      measure: "memberships",
      active: 1,
      endingSoon: 1,
      started: 0,
      renewed: 0,
    });
  });

  it("memberships_boughtBeforeTheSameCustomersOneEnded_isRenewed", async () => {
    const { venueId, planId } = await newPlan();
    const phone = uniquePhone();
    await sell(planId, addDays(today(), -20), addDays(today(), 2), phone);
    await sell(planId, addDays(today(), 3), addDays(today(), 33), phone);
    await sell(planId, addDays(today(), 3), addDays(today(), 33));

    const [row] = await summaries({
      measures: ["memberships"],
      venueId,
      from: addDays(today(), 3),
      to: addDays(today(), 3),
    });

    expect(row).toMatchObject({ started: 2, renewed: 1 });
  });
});

describe("SUM-04 receipt checks", () => {
  it("receiptChecks_averageWaitRejectedShareAndWaitingNow", async () => {
    const { venueId, resourceId } = await newVenue();
    const playOn = addDays(today(), 2);
    const [quick, slow, rejected] = [
      await sendReceipt(resourceId, at(playOn, 10)),
      await sendReceipt(resourceId, at(playOn, 12)),
      await sendReceipt(resourceId, at(playOn, 14)),
    ];
    await sendReceipt(resourceId, at(playOn, 16));
    for (const id of [quick, slow]) await check(id, "ACCEPTED");
    await check(rejected, "REJECTED");
    const decided = new Date();
    const minutesAgo = (minutes: number) => new Date(decided.getTime() - minutes * MS_PER_MINUTE);
    await movePaymentTimes(quick, { createdAt: minutesAgo(10), decidedAt: decided });
    await movePaymentTimes(slow, { createdAt: minutesAgo(50), decidedAt: decided });
    await movePaymentTimes(rejected, { createdAt: minutesAgo(30), decidedAt: decided });

    const [row] = await summaries({ measures: ["receiptChecks"], venueId });

    expect(row).toEqual({
      measure: "receiptChecks",
      checked: 3,
      rejected: 1,
      averageWaitMinutes: 30,
      waiting: 1,
    });
  });

  it("receiptChecks_byStaff_namesWhoChecked_andLeavesWaitingOut", async () => {
    const { venueId, resourceId } = await newVenue();
    const payment = await sendReceipt(resourceId, at(addDays(today(), 2), 10));
    await check(payment, "ACCEPTED");
    await sendReceipt(resourceId, at(addDays(today(), 2), 12));

    const rows = await summaries({ measures: ["receiptChecks"], groupBy: ["staff"], venueId });

    expect(rows).toEqual([
      {
        measure: "receiptChecks",
        userId: tenant.manager.userId,
        checked: 1,
        rejected: 0,
        averageWaitMinutes: 0,
        waiting: null,
      },
    ]);
  });

  it("receiptChecks_waiting_isMeasuredAtEachDaysEnd", async () => {
    const { venueId, resourceId } = await newVenue();
    const [twoDaysAgo, yesterday] = [addDays(today(), -2), addDays(today(), -1)];
    const payment = await sendReceipt(resourceId, at(addDays(today(), 2), 10));
    await check(payment, "ACCEPTED");
    await movePaymentTimes(payment, {
      createdAt: at(twoDaysAgo, 20),
      decidedAt: at(yesterday, 9),
    });

    const rows = await summaries({
      measures: ["receiptChecks"],
      groupBy: ["day"],
      venueId,
      from: twoDaysAgo,
      to: addDays(today(), 1),
    });

    expect(rows).toEqual([
      {
        measure: "receiptChecks",
        period: twoDaysAgo,
        checked: 0,
        rejected: 0,
        averageWaitMinutes: null,
        waiting: 1,
      },
      {
        measure: "receiptChecks",
        period: yesterday,
        checked: 1,
        rejected: 0,
        averageWaitMinutes: 13 * MINUTES_PER_HOUR,
        waiting: 0,
      },
    ]);
  });
});

describe("SUM-05 where bookings come from", () => {
  async function newCustomer() {
    const phone = uniquePhone();
    await call("POST", "/v1/customers", asCustomer(tenant, phone), { name: "Nimal", phone });
    return phone;
  }

  it("bookings_byChannel_countEachChannel", async () => {
    const { venueId, resourceId } = await newVenue();
    const day = addDays(today(), 2);
    const book = async (as: ReturnType<typeof asStaff>, hour: number) =>
      expect(
        (await call("POST", "/v1/bookings", as, { resourceId, startsAt: at(day, hour) })).status,
      ).toBe(201);
    await book(asCustomer(tenant, await newCustomer()), 8);
    await book(asAssistant(tenant, await newCustomer()), 10);
    await walkIn(resourceId, at(day, 12), "CASH");
    await walkIn(resourceId, at(day, 14), "PAY_LATER");

    const rows = await summaries({
      measures: ["bookings"],
      groupBy: ["channel"],
      venueId,
      from: day,
      to: day,
    });

    expect(rows).toEqual([
      { measure: "bookings", channel: "ASSISTANT", count: 1 },
      { measure: "bookings", channel: "CONSOLE", count: 2 },
      { measure: "bookings", channel: "PORTAL", count: 1 },
    ]);
  });

  it("memberships_byChannel_countEachChannel", async () => {
    const as = asStaff(tenant);
    const venueId = (await call("POST", "/v1/venues", as, gymInput({ openingHours: openAllWeek })))
      .body.data.id as number;
    const planId = (await call("POST", "/v1/membership-plans", as, planInput(venueId))).body.data
      .id as number;
    const bought = await call("POST", "/v1/memberships", asCustomer(tenant, await newCustomer()), {
      planId,
    });
    const sold = await call("POST", "/v1/memberships", asStaff(tenant, tenant.frontDesk), {
      planId,
      walkIn: { customerName: "Nimal", customerPhone: uniquePhone(), payment: "CASH" },
    });
    expect([bought.status, sold.status]).toEqual([201, 201]);

    const rows = await summaries({ measures: ["memberships"], groupBy: ["channel"], venueId });

    expect(rows).toMatchObject([
      { measure: "memberships", channel: "CONSOLE", started: 1, active: 1 },
      { measure: "memberships", channel: "PORTAL", started: 1, active: 0 },
    ]);
  });
});
