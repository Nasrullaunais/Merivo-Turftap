import { beforeAll, describe, expect, it } from "bun:test";

import {
  asStaff,
  call,
  createTenant,
  historyOf,
  rolledBack,
  type TestTenant,
  uniquePhone,
  venueInput,
} from "../../test/fixtures";
import * as venuesService from "../venues/venues.service";
import * as staffService from "./staff.service";

describe("HIS-01 staff changes are recorded", () => {
  let tenant: TestTenant;
  let venueId: number;
  beforeAll(async () => {
    tenant = await createTenant();
    venueId = (await venuesService.create(tenant.owner.auth, venueInput())).id;
  });

  const addManager = async (phone = uniquePhone()) =>
    (await call("POST", "/v1/staff", asStaff(tenant), { phone, name: "Nadeesha", role: "MANAGER" }))
      .body.data.id as number;

  it("createUpdateAndDelete_recordTenantWideEntriesWithoutThePhone", async () => {
    const phone = uniquePhone();
    const staffId = await addManager(phone);
    await call("PATCH", `/v1/staff/${staffId}`, asStaff(tenant), {
      allVenues: false,
      venueIds: [venueId],
    });
    await call("DELETE", `/v1/staff/${staffId}`, asStaff(tenant));

    const entries = await historyOf("staff", staffId);
    expect(entries).toMatchObject([
      {
        action: "staff.created",
        venueId: null,
        actorType: "staff",
        userId: tenant.owner.userId,
        changes: {
          phone: "changed",
          name: "changed",
          role: [null, "MANAGER"],
          allVenues: [null, true],
        },
      },
      { action: "staff.updated" },
      { action: "staff.deleted", changes: { role: ["MANAGER", null] } },
    ]);
    expect(entries[1]!.changes).toEqual({ allVenues: [true, false], venueIds: [[], [venueId]] });
    expect(JSON.stringify(entries)).not.toContain(phone.slice("+94".length));
    expect(JSON.stringify(entries)).not.toContain("Nadeesha");
  });

  it("rename_recordsThatTheNameChangedWithoutEitherName", async () => {
    const staffId = await addManager();
    await call("PATCH", `/v1/staff/${staffId}`, asStaff(tenant), { name: "Ruwan" });

    const [, renamed] = await historyOf("staff", staffId);
    expect(renamed).toMatchObject({ action: "staff.updated", changes: { name: "changed" } });
    expect(JSON.stringify(renamed)).not.toContain("Ruwan");
  });

  it("delete_byAManagerLimitedToOneVenue_recordsEveryVenueOfTheStaffMember", async () => {
    const otherVenueId = (await venuesService.create(tenant.owner.auth, venueInput())).id;
    const staffId = await addManager();
    await call("PATCH", `/v1/staff/${staffId}`, asStaff(tenant), {
      allVenues: false,
      venueIds: [venueId, otherVenueId],
    });
    const limited = { ...tenant.manager.auth, venueIds: [venueId] };
    await staffService.remove(limited, staffId);

    const [, , deleted] = await historyOf("staff", staffId);
    expect(deleted!.changes).toMatchObject({ venueIds: [[venueId, otherVenueId], null] });
  });

  it("update_thatRollsBack_recordsNothing", async () => {
    const staffId = await addManager();
    await rolledBack(() => staffService.update(tenant.owner.auth, staffId, { role: "FRONT_DESK" }));
    expect(await historyOf("staff", staffId)).toHaveLength(1);
  });
});
