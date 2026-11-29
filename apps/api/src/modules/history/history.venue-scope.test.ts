import { beforeAll, describe, expect, it } from "bun:test";

import {
  asStaff,
  call,
  createTenant,
  historyOf,
  limitToVenues,
  resourceInput,
  type TestTenant,
  venueInput,
} from "../../test/fixtures";

describe("SIG-06 History of staff limited to some venues", () => {
  let tenant: TestTenant;
  let resourceA: number;
  let resourceB: number;
  let venueA: number;
  const asManager = () => asStaff(tenant, tenant.manager);

  beforeAll(async () => {
    tenant = await createTenant();
    const addVenue = async () =>
      (await call("POST", "/v1/venues", asStaff(tenant), venueInput())).body.data.id as number;
    const addResource = async (venueId: number) =>
      (await call("POST", "/v1/resources", asStaff(tenant), resourceInput(venueId))).body.data
        .id as number;
    venueA = await addVenue();
    const venueB = await addVenue();
    resourceA = await addResource(venueA);
    resourceB = await addResource(venueB);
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
});
