import { describe, expect, it } from "bun:test";
import { z } from "zod";

import { checkInRefusal } from "./check-ins";
import { PhoneInput, Timestamp } from "./common";
import { membershipLastDay } from "./memberships";
import { CreatePriceRule } from "./price-rules";
import { CreateResource, UpdateResource } from "./resources";
import { CreateVenue, openOn, UpdateVenue } from "./venues";

describe("SIG-01 phone numbers", () => {
  it.each(["0771234567", "077 123 4567", "+94 77 123 4567", "94771234567"])(
    "PhoneInput_stores %s as +94771234567",
    (typed) => {
      expect(PhoneInput.parse(typed)).toBe("+94771234567");
    },
  );

  it("PhoneInput_refusesSomethingThatIsNotAPhoneNumber", () => {
    expect(PhoneInput.safeParse("12345").success).toBe(false);
  });
});

describe("Timestamp", () => {
  it("decode_needsAZoneAndEncode_writesZ", () => {
    expect(Timestamp.safeParse("2026-12-01T13:30:00").success).toBe(false);
    const date = z.decode(Timestamp, "2026-12-01T13:30:00Z");
    expect(z.encode(Timestamp, date)).toBe("2026-12-01T13:30:00.000Z");
  });
});

describe("VEN-01 venue schemas", () => {
  const venue = {
    name: "Arena",
    address: "Colombo",
    phone: "0112345678",
    openingHours: [{ weekday: 1, opens: "06:00", closes: "24:00" }],
  };

  it("UpdateVenue_leavesOutFieldsThatWereNotSent", () => {
    expect(UpdateVenue.parse({})).toEqual({});
    expect(UpdateVenue.parse({ description: null })).toEqual({ description: null });
  });

  const withHours = (...stretches: [number, string, string][]) => ({
    ...venue,
    openingHours: stretches.map(([weekday, opens, closes]) => ({ weekday, opens, closes })),
  });

  it.each([
    ["a break", withHours([1, "08:00", "12:00"], [1, "15:00", "23:00"])],
    ["a late night", withHours([5, "18:00", "02:00"])],
    ["around the clock", withHours([5, "04:00", "04:00"])],
    ["only after midnight", withHours([5, "00:30", "03:00"])],
    ["stretches that touch", withHours([5, "18:00", "24:00"], [5, "00:00", "02:00"])],
  ])("CreateVenue_acceptsOpenStretches %s", (_, input) => {
    expect(CreateVenue.safeParse(input).success).toBe(true);
  });

  it.each([
    ["closing before opening", withHours([1, "22:00", "10:00"])],
    ["closing after 04:00 the next morning", withHours([5, "18:00", "05:00"])],
    ["opening and closing at once", withHours([1, "10:00", "10:00"])],
    ["overlapping stretches", withHours([1, "08:00", "12:00"], [1, "11:00", "13:00"])],
    ["overlapping after midnight", withHours([5, "20:00", "03:00"], [5, "01:00", "02:00"])],
  ])("CreateVenue_refuses %s", (_, input) => {
    expect(CreateVenue.safeParse(input).success).toBe(false);
  });

  it("openOn_addsTheNightBeforeAndJoinsStretchesThatTouch", () => {
    const hours = withHours([4, "20:00", "02:00"], [5, "04:00", "04:00"], [6, "09:00", "12:00"]);
    expect(openOn(hours.openingHours, 5)).toEqual([
      { start: 0, end: 120 },
      { start: 240, end: 1680 },
    ]);
    expect(openOn(hours.openingHours, 6)).toEqual([
      { start: 0, end: 240 },
      { start: 540, end: 720 },
    ]);
    expect(openOn(hours.openingHours, 7)).toEqual([]);
  });
});

describe("VEN-05 Price Rule schemas", () => {
  const rule = (startTime: string, endTime: string) => ({
    resourceId: 1,
    weekdays: [5],
    startTime,
    endTime,
    price: { amount: 300_000, currency: "LKR" },
  });

  it.each([
    ["18:00", "24:00"],
    ["22:00", "02:00"],
    ["00:00", "04:00"],
  ])("CreatePriceRule_accepts %s to %s", (startTime, endTime) => {
    expect(CreatePriceRule.safeParse(rule(startTime, endTime)).success).toBe(true);
  });

  it.each([
    ["22:00", "05:00"],
    ["18:00", "18:00"],
    ["02:00", "01:00"],
  ])("CreatePriceRule_refuses %s to %s", (startTime, endTime) => {
    expect(CreatePriceRule.safeParse(rule(startTime, endTime)).success).toBe(false);
  });
});

describe("VEN-03 venue payment settings schemas", () => {
  const venue = { name: "Arena", address: "Colombo", phone: "0112345678", openingHours: [] };

  it("CreateVenue_startsWithTwentyMinutesNoPayAtVenueAndTwoSeriesPaymentDays", () => {
    expect(CreateVenue.parse(venue)).toMatchObject({
      paymentTimeLimitMinutes: 20,
      payAtVenue: false,
      seriesPaymentDaysBefore: 2,
    });
  });

  it.each([1, 7])("UpdateVenue_acceptsSeriesPaymentDays %i", (days) => {
    expect(UpdateVenue.parse({ seriesPaymentDaysBefore: days })).toEqual({
      seriesPaymentDaysBefore: days,
    });
  });

  it.each([0, 8, 2.5])("UpdateVenue_refusesSeriesPaymentDays %d", (days) => {
    expect(UpdateVenue.safeParse({ seriesPaymentDaysBefore: days }).success).toBe(false);
  });
});

describe("VEN-04 resource schemas", () => {
  const court = {
    venueId: 1,
    name: "Court 1",
    type: "FUTSAL_COURT",
    slotMinutes: 60,
    price: { amount: 450_000, currency: "LKR" },
  };
  const errorsOf = (result: { error?: z.ZodError }) =>
    result.error?.issues.map((issue) => ({ path: issue.path, message: issue.message }));

  it("CreateResource_startsBookingsEvery30MinutesUnlessTold", () => {
    expect(CreateResource.parse(court).startIntervalMinutes).toBe(30);
    expect(CreateResource.parse({ ...court, startIntervalMinutes: 60 }).startIntervalMinutes).toBe(
      60,
    );
  });

  it.each([45, 90, 20])("CreateResource_refusesA %i-minute slot", (slotMinutes) => {
    expect(CreateResource.safeParse({ ...court, slotMinutes }).success).toBe(false);
  });

  it("CreateResource_refusesAStartIntervalLongerThanTheSlot", () => {
    const result = CreateResource.safeParse({
      ...court,
      slotMinutes: 15,
      startIntervalMinutes: 30,
    });
    expect(errorsOf(result)).toEqual([
      { path: ["startIntervalMinutes"], message: "Must not be longer than the slot length" },
    ]);
  });

  it("UpdateResource_neverPicksUpTheDefaultStartInterval", () => {
    expect(UpdateResource.parse({ slotMinutes: 15 })).toEqual({ slotMinutes: 15 });
  });
});

describe("MEM-02 D-28 a membership's last day", () => {
  it.each([
    ["2027-03-01", 10, "DAYS", "2027-03-10"],
    ["2027-12-30", 3, "DAYS", "2028-01-01"],
    ["2027-01-15", 1, "MONTHS", "2027-02-14"],
    ["2027-01-01", 1, "MONTHS", "2027-01-31"],
    ["2027-01-31", 1, "MONTHS", "2027-02-28"],
    ["2028-01-31", 1, "MONTHS", "2028-02-29"],
    ["2027-11-30", 3, "MONTHS", "2028-02-29"],
    ["2027-03-31", 1, "MONTHS", "2027-04-30"],
  ] as const)("membershipLastDay_from %s for %i %s ends %s", (startsOn, count, unit, last) => {
    expect(membershipLastDay(startsOn, count, unit)).toBe(last);
  });
});

describe("MEM-05 who may check in", () => {
  const TODAY = "2026-12-10";
  const membership = {
    status: "ACTIVE" as const,
    startsOn: "2026-12-01",
    endsOn: "2026-12-31",
    balance: { amount: 0, currency: "LKR" as const },
  };

  it.each([
    ["an active, paid membership on its first day", { startsOn: TODAY }, undefined],
    ["an active, paid membership on its last day", { endsOn: TODAY }, undefined],
    ["one waiting for payment", { status: "AWAITING_PAYMENT" }, "NOT_PAID"],
    ["one whose receipt waits for a check", { status: "AWAITING_CHECK" }, "NOT_PAID"],
    ["one not paid in time", { status: "EXPIRED" }, "NOT_PAID"],
    ["one with a Balance still owed", { balance: { amount: 1, currency: "LKR" } }, "BALANCE_OWED"],
    ["one starting tomorrow", { startsOn: "2026-12-11" }, "NOT_STARTED"],
    ["one that ended yesterday but isn't marked yet", { endsOn: "2026-12-09" }, "ENDED"],
    ["one marked ended", { status: "ENDED" }, "ENDED"],
    ["a cancelled one", { status: "CANCELLED" }, "CANCELLED"],
  ] as const)("checkInRefusal_gives the right answer for %s", (_, change, refusal) => {
    expect(checkInRefusal({ ...membership, ...change }, TODAY)).toBe(refusal);
  });
});
