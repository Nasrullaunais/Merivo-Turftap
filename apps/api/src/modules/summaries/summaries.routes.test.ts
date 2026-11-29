import { beforeAll, describe, expect, it } from "bun:test";

import { addDays, instantAt, todayIn } from "../../lib/time";
import {
  asCustomer,
  asStaff,
  call,
  createTenant,
  limitToVenues,
  resourceInput,
  type TestTenant,
  uniquePhone,
  venueInput,
} from "../../test/fixtures";

const TIME_ZONE = "Asia/Colombo";
const TEN_O_CLOCK = 10 * 60;
const PRICE_CENTS = 250_000;
const openAllWeek = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
  weekday,
  opens: "06:00",
  closes: "23:00",
}));

describe("SUM-* who sees Summaries", () => {
  let tenant: TestTenant;
  let venueA: number;
  let venueB: number;
  const today = () => todayIn(TIME_ZONE);
  const moneyToday = (extra = "") =>
    `/v1/summaries?measures=moneyTaken&from=${today()}&to=${today()}${extra}`;

  /** A venue where one walk-in was paid in cash today. */
  async function venueWithCash() {
    const as = asStaff(tenant);
    const venueId = (
      await call("POST", "/v1/venues", as, venueInput({ openingHours: openAllWeek }))
    ).body.data.id as number;
    const resource = await call("POST", "/v1/resources", as, resourceInput(venueId));
    await call("POST", "/v1/bookings", as, {
      resourceId: resource.body.data.id,
      startsAt: instantAt(addDays(today(), 2), TEN_O_CLOCK, TIME_ZONE).toISOString(),
      walkIn: { customerName: "Kamala", customerPhone: uniquePhone(), payment: "CASH" },
    });
    return venueId;
  }

  beforeAll(async () => {
    tenant = await createTenant();
    venueA = await venueWithCash();
    venueB = await venueWithCash();
  });

  it("list_asOwnerOrManager_givesTheNumbers", async () => {
    for (const who of [tenant.owner, tenant.manager]) {
      const reply = await call("GET", moneyToday("&groupBy=venue"), asStaff(tenant, who));
      expect(reply.status).toBe(200);
      expect(reply.body.data.content).toEqual([
        {
          measure: "moneyTaken",
          venueId: venueA,
          amount: { amount: PRICE_CENTS, currency: "LKR" },
        },
        {
          measure: "moneyTaken",
          venueId: venueB,
          amount: { amount: PRICE_CENTS, currency: "LKR" },
        },
      ]);
    }
  });

  it("list_asFrontDeskOrCustomer_isRefused", async () => {
    const frontDesk = await call("GET", moneyToday(), asStaff(tenant, tenant.frontDesk));
    expect(frontDesk.status).toBe(403);
    const customer = await call("GET", moneyToday(), asCustomer(tenant, uniquePhone()));
    expect(customer.status).toBe(403);
  });

  it("list_asAManagerLimitedToOneVenue_countsOnlyThatVenue", async () => {
    const limited = tenant.manager;
    await limitToVenues(tenant, limited, [venueA]);
    const as = asStaff(tenant, limited);

    const all = await call("GET", moneyToday(), as);
    expect(all.body.data.content).toEqual([
      { measure: "moneyTaken", amount: { amount: PRICE_CENTS, currency: "LKR" } },
    ]);
    const other = await call("GET", moneyToday(`&venueId=${venueB}`), as);
    expect(other.status).toBe(404);

    await call("PATCH", `/v1/staff/${limited.staffId}`, asStaff(tenant), { allVenues: true });
  });

  it("list_overThirteenMonths_isRefused", async () => {
    const from = "2025-01-01";
    const ok = await call(
      "GET",
      `/v1/summaries?measures=bookings&from=${from}&to=2026-01-31`,
      asStaff(tenant),
    );
    expect(ok.status).toBe(200);
    const tooLong = await call(
      "GET",
      `/v1/summaries?measures=bookings&from=${from}&to=2026-02-01`,
      asStaff(tenant),
    );
    expect(tooLong.status).toBe(400);
    expect(tooLong.body.errors).toEqual([
      expect.objectContaining({ field: "to", message: "Must be less than 13 months after from" }),
    ]);
  });

  it("list_withAGroupingTheMeasureDoesNotAllow_isRefused", async () => {
    const reply = await call("GET", moneyToday("&groupBy=resource"), asStaff(tenant));
    expect(reply.status).toBe(400);
    expect(reply.body.errors).toEqual([
      expect.objectContaining({ field: "groupBy", message: "resource can't group moneyTaken" }),
    ]);
  });

  it("list_withTwoTimeGroupings_orNoMeasure_isRefused", async () => {
    const twoUnits = await call("GET", moneyToday("&groupBy=day,week"), asStaff(tenant));
    expect(twoUnits.status).toBe(400);
    const none = await call("GET", `/v1/summaries?from=${today()}&to=${today()}`, asStaff(tenant));
    expect(none.status).toBe(400);
  });

  it("list_manyMeasuresAtOnce_givesARowForEach", async () => {
    const reply = await call(
      "GET",
      `/v1/summaries?measures=moneyTaken,bookings&from=${today()}&to=${addDays(today(), 2)}`,
      asStaff(tenant),
    );
    expect(reply.body.data.content).toEqual([
      { measure: "moneyTaken", amount: { amount: 2 * PRICE_CENTS, currency: "LKR" } },
      { measure: "bookings", count: 2 },
    ]);
  });
});
