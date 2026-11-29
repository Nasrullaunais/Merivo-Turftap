import { beforeAll, describe, expect, it } from "bun:test";

import { eq } from "drizzle-orm";

import { db } from "../../lib/db";
import {
  asStaff,
  call,
  createTenant,
  gymInput,
  historyOf,
  planInput,
  type TestTenant,
  uniquePhone,
  venueInput,
} from "../../test/fixtures";
import { historyEntries } from "./history.tables";

describe("History tenant isolation", () => {
  let tenantA: TestTenant;
  let tenantB: TestTenant;
  let venueOfA: number;
  let venueOfB: number;
  let gymOfB: number;

  beforeAll(async () => {
    tenantA = await createTenant();
    tenantB = await createTenant();
    venueOfA = (await call("POST", "/v1/venues", asStaff(tenantA), venueInput())).body.data.id;
    venueOfB = (await call("POST", "/v1/venues", asStaff(tenantB), venueInput())).body.data.id;
    gymOfB = (await call("POST", "/v1/venues", asStaff(tenantB), gymInput())).body.data.id;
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

  it("tenantList_showsOnlyTheCallersTenant", async () => {
    const reply = await call("GET", "/v1/history?size=100", asStaff(tenantA));
    const venues = reply.body.data.content.map(
      (entry: { venueId: number | null }) => entry.venueId,
    );
    expect(venues).toContain(venueOfA);
    expect(venues).not.toContain(venueOfB);
  });

  it("tenantList_filteredByAnotherTenantsVenue_isEmpty", async () => {
    const reply = await call("GET", `/v1/history?venueId=${venueOfB}`, asStaff(tenantA));
    expect(reply.body.data.totalElements).toBe(0);
  });

  it("recordHistory_ofAnotherTenantsMembership_isNotFound", async () => {
    const asB = asStaff(tenantB);
    const planId = (await call("POST", "/v1/membership-plans", asB, planInput(gymOfB))).body.data
      .id;
    const membership = await call("POST", "/v1/memberships", asB, {
      planId,
      walkIn: { customerName: "Sunil", customerPhone: uniquePhone(), payment: "CASH" },
    });
    const path = `/v1/history?subjectType=membership&subjectId=${membership.body.data.id}`;

    const reply = await call("GET", path, asStaff(tenantA));

    expect(reply.status).toBe(404);
    expect(reply.body.code).toBe("tt_mem_003");
  });
});
