import { beforeAll, describe, expect, it } from "bun:test";

import { addDays, instantAt, todayIn, weekdayOf } from "../../lib/time";
import {
  asStaff,
  call,
  createTenant,
  resourceInput,
  type TestTenant,
  uniquePhone,
  venueInput,
} from "../../test/fixtures";

const TIME_ZONE = "Asia/Colombo";
const TEN_O_CLOCK = 10 * 60;

describe("Summaries tenant isolation", () => {
  let tenantA: TestTenant;
  let tenantB: TestTenant;
  let venueOfA: number;
  const today = () => todayIn(TIME_ZONE);
  const allMeasures = (extra = "") =>
    `/v1/summaries?measures=moneyTaken,bookings,fill,memberships,receiptChecks&from=${today()}&to=${addDays(today(), 2)}${extra}`;

  beforeAll(async () => {
    tenantA = await createTenant();
    tenantB = await createTenant();
    const as = asStaff(tenantA);
    const openThatDay = [
      { weekday: weekdayOf(addDays(today(), 2)), opens: "06:00", closes: "23:00" },
    ];
    venueOfA = (await call("POST", "/v1/venues", as, venueInput({ openingHours: openThatDay })))
      .body.data.id;
    const resource = await call("POST", "/v1/resources", as, resourceInput(venueOfA));
    await call("POST", "/v1/bookings", as, {
      resourceId: resource.body.data.id,
      startsAt: instantAt(addDays(today(), 2), TEN_O_CLOCK, TIME_ZONE).toISOString(),
      walkIn: { customerName: "Kamala", customerPhone: uniquePhone(), payment: "CASH" },
    });
  });

  it("list_countsOnlyTheCallersTenant", async () => {
    const ofA = await call("GET", allMeasures(), asStaff(tenantA));
    expect(ofA.body.data.content.length).toBeGreaterThan(0);
    const ofB = await call("GET", allMeasures(), asStaff(tenantB));
    expect(ofB.status).toBe(200);
    expect(ofB.body.data.content).toEqual([]);
  });

  it("list_ofAnotherTenantsVenue_isNotFound", async () => {
    const reply = await call("GET", allMeasures(`&venueId=${venueOfA}`), asStaff(tenantB));
    expect(reply.status).toBe(404);
  });
});
