import { describe, expect, it } from "vitest";

import { openStateAt, readinessOf } from "./venueModel";

// Monday 30 November 2026; Colombo is 5 h 30 min ahead of UTC.
const colomboAt = (time: string, date = "2026-11-30") =>
  new Date(new Date(`${date}T${time}:00+05:30`).toISOString());
const weekdays = {
  timeZone: "Asia/Colombo",
  openingHours: [1, 2, 3, 4, 5].map((weekday) => ({ weekday, opens: "06:00", closes: "22:00" })),
};

describe("openStateAt", () => {
  it("openStateAt_duringTheHours_isOpenUntilClosing", () => {
    expect(openStateAt(colomboAt("10:00"), weekdays)).toEqual({
      kind: "open",
      closes: "22:00",
      closingSoon: false,
    });
  });

  it("openStateAt_inTheLastHour_isClosingSoon", () => {
    expect(openStateAt(colomboAt("21:15"), weekdays)).toMatchObject({ closingSoon: true });
  });

  it("openStateAt_beforeOpening_opensLaterToday", () => {
    expect(openStateAt(colomboAt("05:00"), weekdays)).toEqual({
      kind: "closed",
      next: { inDays: 0, date: "2026-11-30", opens: "06:00" },
    });
  });

  it("openStateAt_atClosingTime_opensTomorrow", () => {
    expect(openStateAt(colomboAt("22:00"), weekdays)).toEqual({
      kind: "closed",
      next: { inDays: 1, date: "2026-12-01", opens: "06:00" },
    });
  });

  it("openStateAt_onFridayNight_skipsTheWeekend", () => {
    expect(openStateAt(colomboAt("23:00", "2026-12-04"), weekdays)).toMatchObject({
      next: { inDays: 3, date: "2026-12-07" },
    });
  });

  it("openStateAt_onAClosedDate_givesTheReasonAndSkipsClosedDays", () => {
    const closed = [
      { date: "2026-11-30", reason: "Poya day" },
      { date: "2026-12-01", reason: null },
    ];
    expect(openStateAt(colomboAt("10:00"), weekdays, closed)).toEqual({
      kind: "closedDate",
      reason: "Poya day",
      next: { inDays: 2, date: "2026-12-02", opens: "06:00" },
    });
  });

  it("openStateAt_usesTheVenuesClockNotUtc", () => {
    // 19:00 UTC on Sunday is already 00:30 on Monday in Colombo: Sunday night's late hours.
    const hours = { ...weekdays, openingHours: [{ weekday: 7, opens: "22:00", closes: "02:00" }] };
    expect(openStateAt(new Date("2026-11-29T19:00:00Z"), hours)).toEqual({
      kind: "open",
      closes: "02:00",
      closingSoon: false,
    });
  });

  it("openStateAt_withNoHours_neverOpens", () => {
    expect(openStateAt(colomboAt("10:00"), { ...weekdays, openingHours: [] })).toEqual({
      kind: "closed",
      next: undefined,
    });
  });
});

describe("readinessOf", () => {
  const bankAccount = {
    bankName: "Bank of Ceylon",
    branch: null,
    accountName: "City Arena",
    accountNumber: "0071234",
  };
  const venue = {
    openingHours: weekdays.openingHours,
    payAtVenue: false,
    bankAccount,
    hasGym: false,
  };

  it("readinessOf_aVenueWithResourcesHoursAndABankAccount_isReadyWithoutPhotos", () => {
    expect(readinessOf(venue, 2, 0)).toEqual({
      resources: true,
      hours: true,
      payment: true,
      photos: false,
      required: ["resources", "hours", "payment"],
      missing: [],
    });
  });

  it("readinessOf_payAtVenue_needsNoBankAccount", () => {
    expect(readinessOf({ ...venue, bankAccount: null, payAtVenue: true }, 1, 0).missing).toEqual(
      [],
    );
  });

  it("readinessOf_aNewVenue_listsEveryStepInOrder", () => {
    expect(
      readinessOf({ openingHours: [], payAtVenue: false, bankAccount: null, hasGym: false }, 0, 3)
        .missing,
    ).toEqual(["resources", "hours", "payment"]);
  });

  it("readinessOf_aGymWithoutResources_isReady", () => {
    const gym = readinessOf({ ...venue, hasGym: true }, 0, 0);
    expect(gym.missing).toEqual([]);
    expect(gym.required).toEqual(["hours", "payment"]);
  });
});
