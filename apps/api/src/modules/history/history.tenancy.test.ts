import { beforeAll, describe, expect, it } from "bun:test";

import { eq } from "drizzle-orm";

import { db } from "../../lib/db";
import {
  asStaff,
  call,
  createTenant,
  historyOf,
  type TestTenant,
  venueInput,
} from "../../test/fixtures";
import { historyEntries } from "./history.tables";

describe("History tenant isolation", () => {
  let tenantA: TestTenant;
  let tenantB: TestTenant;
  let venueOfA: number;
  let venueOfB: number;

  beforeAll(async () => {
    tenantA = await createTenant();
    tenantB = await createTenant();
    venueOfA = (await call("POST", "/v1/venues", asStaff(tenantA), venueInput())).body.data.id;
    venueOfB = (await call("POST", "/v1/venues", asStaff(tenantB), venueInput())).body.data.id;
  });

  it("change_isRecordedInTheCallersTenant", async () => {
    await call("PATCH", `/v1/venues/${venueOfA}`, asStaff(tenantA), { name: "A's arena" });
    const entries = await historyOf("venue", venueOfA);
    expect(entries.map((entry) => entry.tenantId)).toEqual([tenantA.id, tenantA.id]);
  });

  it("refusedChangeToAnotherTenantsRecord_recordsNothing", async () => {
    const reply = await call("PATCH", `/v1/venues/${venueOfB}`, asStaff(tenantA), {
      name: "Taken over",
    });
    expect(reply.status).toBe(404);
    expect((await historyOf("venue", venueOfB)).map((entry) => entry.action)).toEqual([
      "venue.created",
    ]);
  });

  it("anotherTenantsHistory_namesNoneOfThisTenantsStaff", async () => {
    const staffOfA = [tenantA.owner, tenantA.manager, tenantA.frontDesk].map((s) => s.userId);
    const ofB = await db()
      .select()
      .from(historyEntries)
      .where(eq(historyEntries.tenantId, tenantB.id));
    expect(ofB.length).toBeGreaterThan(0);
    expect(ofB.filter((entry) => staffOfA.includes(entry.userId!))).toEqual([]);
  });
});
