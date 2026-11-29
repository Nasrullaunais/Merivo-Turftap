import { beforeAll, describe, expect, it } from "bun:test";

import { addDays, instantAt, todayIn } from "../../lib/time";
import {
  asStaff,
  call,
  createTenant,
  historyOf,
  limitToVenues,
  resourceInput,
  type TestTenant,
  uniquePhone,
  venueInput,
} from "../../test/fixtures";

const TIME_ZONE = "Asia/Colombo";
const TEN_AM = 10 * 60;
const openAllWeek = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
  weekday,
  opens: "06:00",
  closes: "23:00",
}));

describe("SIG-06 History of staff limited to some venues", () => {
  let tenant: TestTenant;
  let resourceA: number;
  let resourceB: number;
  let venueA: number;
  let bookingB: number;
  const asManager = () => asStaff(tenant, tenant.manager);

  beforeAll(async () => {
    tenant = await createTenant();
    const addVenue = async () =>
      (await call("POST", "/v1/venues", asStaff(tenant), venueInput({ openingHours: openAllWeek })))
        .body.data.id as number;
    const addResource = async (venueId: number) =>
      (await call("POST", "/v1/resources", asStaff(tenant), resourceInput(venueId))).body.data
        .id as number;
    venueA = await addVenue();
    const venueB = await addVenue();
    resourceA = await addResource(venueA);
    resourceB = await addResource(venueB);
    bookingB = (
      await call("POST", "/v1/bookings", asStaff(tenant), {
        resourceId: resourceB,
        startsAt: instantAt(addDays(todayIn(TIME_ZONE), 2), TEN_AM, TIME_ZONE).toISOString(),
        walkIn: { customerName: "Kamala", customerPhone: uniquePhone(), payment: "PAY_LATER" },
      })
    ).body.data.id;
    await limitToVenues(tenant, tenant.manager, [venueA]);
  });

  it("change_atTheirVenue_isRecordedAtThatVenue", async () => {
    await call("PATCH", `/v1/resources/${resourceA}`, asManager(), { name: "Court A1" });
    const [, updated] = await historyOf("resource", resourceA);
    expect(updated).toMatchObject({ venueId: venueA, userId: tenant.manager.userId });
  });

  it("refusedChange_atAnotherVenue_recordsNothing", async () => {
    const reply = await call("PATCH", `/v1/resources/${resourceB}`, asManager(), { name: "Mine" });
    expect(reply.status).toBe(404);
    expect(await historyOf("resource", resourceB)).toHaveLength(1);
  });

  it("tenantList_showsOnlyTheirVenuesAndNoTenantWideChanges", async () => {
    const all = await call("GET", "/v1/history?size=100", asStaff(tenant));
    const theirs = await call("GET", "/v1/history?size=100", asManager());

    const venuesIn = (reply: typeof all) =>
      new Set(reply.body.data.content.map((entry: { venueId: number | null }) => entry.venueId));
    expect(venuesIn(all)).toContain(null);
    expect(venuesIn(theirs)).toEqual(new Set([venueA]));
  });

  it("recordHistory_atAnotherVenue_isNotFound", async () => {
    const reply = await call(
      "GET",
      `/v1/history?subjectType=booking&subjectId=${bookingB}`,
      asManager(),
    );
    expect(reply.status).toBe(404);
    expect(reply.body.code).toBe("tt_bkg_001");
  });
});
