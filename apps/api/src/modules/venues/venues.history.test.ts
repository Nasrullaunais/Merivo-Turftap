import { beforeAll, describe, expect, it } from "bun:test";

import { addDays, todayIn } from "../../lib/time";
import {
  asStaff,
  call,
  createTenant,
  historyOf,
  priceRuleInput,
  resourceInput,
  rolledBack,
  type TestTenant,
  uploadPhotoFile,
  venueInput,
} from "../../test/fixtures";
import * as blockedTimesService from "./blocked-times.service";
import * as closedDatesService from "./closed-dates.service";
import * as priceRulesService from "./price-rules.service";
import * as resourcesService from "./resources.service";
import * as venuesService from "./venues.service";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

describe("HIS-01 venue changes are recorded", () => {
  let tenant: TestTenant;
  let venueId: number;
  let resourceId: number;
  const owner = () => tenant.owner.auth;

  beforeAll(async () => {
    tenant = await createTenant();
    venueId = (await venuesService.create(owner(), venueInput())).id;
    resourceId = (await resourcesService.create(owner(), resourceInput(venueId))).id;
  });

  it("venue_createUpdateAndDelete_recordWhoChangedWhichFields", async () => {
    const venue = await venuesService.create(owner(), venueInput({ name: "Kick Off" }));
    await venuesService.update(tenant.manager.auth, venue.id, {
      name: "Kick Off Arena",
      address: venue.address,
    });
    await venuesService.remove(owner(), venue.id);

    const [created, updated, deleted] = await historyOf("venue", venue.id);
    expect(created).toMatchObject({
      tenantId: tenant.id,
      venueId: venue.id,
      action: "venue.created",
      actorType: "staff",
      userId: tenant.owner.userId,
      customerId: null,
      changes: { name: [null, "Kick Off"], active: [null, true] },
    });
    expect(updated).toMatchObject({ action: "venue.updated", userId: tenant.manager.userId });
    expect(updated!.changes).toEqual({ name: ["Kick Off", "Kick Off Arena"] });
    expect(deleted).toMatchObject({ action: "venue.deleted", changes: { active: [true, false] } });
  });

  it("venue_saveThatChangesNothing_recordsNothing", async () => {
    const venue = await venuesService.create(owner(), venueInput());
    await venuesService.update(owner(), venue.id, { name: venue.name });
    expect((await historyOf("venue", venue.id)).map((entry) => entry.action)).toEqual([
      "venue.created",
    ]);
  });

  it("venue_changeThatRollsBack_recordsNothing", async () => {
    const before = await historyOf("venue", venueId);
    await rolledBack(() => venuesService.update(owner(), venueId, { name: "Rolled back" }));
    expect(await historyOf("venue", venueId)).toEqual(before);
  });

  it("resource_changes_areRecordedAtItsVenue", async () => {
    const resource = await resourcesService.create(owner(), resourceInput(venueId));
    await resourcesService.update(owner(), resource.id, {
      price: { amount: 300_000, currency: "LKR" },
    });
    await resourcesService.remove(owner(), resource.id);

    const entries = await historyOf("resource", resource.id);
    expect(entries.map(({ action, venueId }) => ({ action, venueId }))).toEqual([
      { action: "resource.created", venueId },
      { action: "resource.updated", venueId },
      { action: "resource.deleted", venueId },
    ]);
    expect(entries[1]!.changes).toEqual({
      price: [
        { amount: 250_000, currency: "LKR" },
        { amount: 300_000, currency: "LKR" },
      ],
    });
  });

  it("priceRule_changes_areRecordedAtTheVenueOfItsResource", async () => {
    const rule = await priceRulesService.create(owner(), priceRuleInput(resourceId));
    await priceRulesService.update(owner(), rule.id, { endTime: "21:00" });
    await priceRulesService.remove(owner(), rule.id);

    const [created, updated, deleted] = await historyOf("price-rule", rule.id);
    expect(created).toMatchObject({ action: "price-rule.created", venueId });
    expect(updated).toMatchObject({ venueId, changes: { endTime: ["22:00", "21:00"] } });
    expect(deleted).toMatchObject({
      action: "price-rule.deleted",
      venueId,
      changes: { startTime: ["18:00", null], resourceId: [resourceId, null] },
    });
  });

  it("closedDate_changes_areRecorded", async () => {
    const date = addDays(todayIn("Asia/Colombo"), 10);
    const closed = await closedDatesService.create(owner(), { venueId, date, reason: null });
    await closedDatesService.update(owner(), closed.id, { reason: "Poya day" });
    await closedDatesService.remove(owner(), closed.id);

    const entries = await historyOf("closed-date", closed.id);
    expect(entries.map((entry) => [entry.action, entry.changes])).toEqual([
      ["closed-date.created", { venueId: [null, venueId], date: [null, date] }],
      ["closed-date.updated", { reason: [null, "Poya day"] }],
      [
        "closed-date.deleted",
        { venueId: [venueId, null], date: [date, null], reason: ["Poya day", null] },
      ],
    ]);
  });

  it("blockedTime_changes_areRecordedAtTheVenueOfItsResource", async () => {
    const startsAt = new Date(Date.now() + 5 * MS_PER_DAY);
    const endsAt = new Date(startsAt.getTime() + MS_PER_DAY / 24);
    const block = await blockedTimesService.create(owner(), {
      resourceId,
      startsAt,
      endsAt,
      reason: "Repairs",
    });
    await blockedTimesService.update(owner(), block.id, { reason: "Repainting" });
    await blockedTimesService.remove(owner(), block.id);

    const [created, updated, deleted] = await historyOf("blocked-time", block.id);
    expect(created).toMatchObject({
      venueId,
      changes: { startsAt: [null, startsAt.toISOString()] },
    });
    expect(updated!.changes).toEqual({ reason: ["Repairs", "Repainting"] });
    expect(deleted).toMatchObject({ action: "blocked-time.deleted", venueId });
  });

  it("photo_changesThroughTheApi_recordTheRequestId", async () => {
    const as = asStaff(tenant);
    const add = async () => {
      const fileId = await uploadPhotoFile(as);
      return (await call("POST", "/v1/photos", as, { fileId, resourceId })).body.data.id as number;
    };
    const first = await add();
    const second = await add();
    const moved = await call("PATCH", `/v1/photos/${second}`, as, { position: 1 });
    await call("DELETE", `/v1/photos/${first}`, as);

    const [created, movedEntry] = await historyOf("photo", second);
    expect(created).toMatchObject({ action: "photo.created", venueId });
    expect(movedEntry).toMatchObject({
      action: "photo.moved",
      venueId,
      changes: { position: [2, 1] },
      requestId: moved.headers.get("x-request-id"),
    });
    expect(await historyOf("photo", first)).toMatchObject([
      { action: "photo.created" },
      { action: "photo.deleted", changes: { position: [2, null] } },
    ]);
  });
});
