import { beforeAll, describe, expect, it } from "bun:test";

import { sql } from "drizzle-orm";

import { db, transaction } from "../../lib/db";
import { runWithRequestContext } from "../../lib/request-context";
import { createTenant, historyOf, type TestTenant, venueInput } from "../../test/fixtures";
import * as venuesService from "../venues/venues.service";
import * as historyService from "./history.service";

const REFUSED = { cause: { message: "History entries can't be changed or deleted" } };

describe("HIS-01 History", () => {
  let tenant: TestTenant;
  let venueId: number;
  beforeAll(async () => {
    tenant = await createTenant();
    venueId = (await venuesService.create(tenant.owner.auth, venueInput())).id;
  });

  it("update_isRefusedByTheDatabase", async () => {
    const change = Promise.resolve(
      db().execute(sql`update history_entries set reason = 'edited' where subject_id = ${venueId}`),
    );
    await expect(change).rejects.toMatchObject(REFUSED);
    expect((await historyOf("venue", venueId))[0]!.reason).toBeNull();
  });

  it("delete_isRefusedByTheDatabase", async () => {
    const removal = Promise.resolve(
      db().execute(sql`delete from history_entries where subject_id = ${venueId}`),
    );
    await expect(removal).rejects.toMatchObject(REFUSED);
    expect(await historyOf("venue", venueId)).toHaveLength(1);
  });

  it("record_savesTheRequestIdSoMonitoringCanFindTheEntry", async () => {
    await runWithRequestContext({ requestId: "req-history-1" }, () =>
      venuesService.update(tenant.owner.auth, venueId, { description: "Floodlit" }),
    );
    const [, updated] = await historyOf("venue", venueId);
    expect(updated!.requestId).toBe("req-history-1");
  });

  it("record_refusesToRunOutsideATransaction", async () => {
    const outside = historyService.record(tenant.owner.auth, {
      action: "venue.updated",
      subject: { id: venueId },
      venueId,
      changes: { name: ["A", "B"] },
    });
    await expect(outside).rejects.toThrow("inside its transaction");
  });

  it("record_refusesACallerWhoIsNotSignedIn", async () => {
    const anonymous = transaction(() =>
      historyService.record(tenant.publicAuth, {
        action: "venue.updated",
        subject: { id: venueId },
        venueId,
        changes: { name: ["A", "B"] },
      }),
    );
    await expect(anonymous).rejects.toThrow("isn't signed in");
  });

  it("changesOf_keepsOnlyFieldsThatChangedWithDatesAsText", () => {
    const at = new Date("2026-12-01T10:00:00Z");
    const before = { id: 1, updatedAt: at, name: "A", startsAt: at, price: { amount: 100 } };
    const after = { ...before, updatedAt: new Date(), startsAt: new Date("2026-12-02T10:00:00Z") };
    expect(historyService.changesOf(before, after)).toEqual({
      startsAt: ["2026-12-01T10:00:00.000Z", "2026-12-02T10:00:00.000Z"],
    });
  });

  it("changesOf_recordsEveryFieldOfACreateAndADelete", () => {
    const row = { id: 7, name: "Court 1", note: null };
    expect(historyService.changesOf(null, row)).toEqual({ name: [null, "Court 1"] });
    expect(historyService.changesOf(row, null)).toEqual({ name: ["Court 1", null] });
  });

  it("changesOf_hidesBothValuesOfAPersonalField", () => {
    const before = { name: "Nimal", phone: "+94771234567" };
    const after = { name: "Nimal", phone: "+94777654321" };
    expect(historyService.changesOf(before, after, ["name", "phone"])).toEqual({
      phone: "changed",
    });
  });
});
