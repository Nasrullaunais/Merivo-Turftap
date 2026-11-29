import { beforeAll, describe, expect, it } from "bun:test";

import type { AuthContext } from "../../lib/auth/context";
import { addDays, todayIn } from "../../lib/time";
import {
  createTenant,
  gymInput,
  historyOf,
  moveMembershipDays,
  passMembershipTimeLimit,
  planInput,
  rolledBack,
  type TestTenant,
  uniquePhone,
} from "../../test/fixtures";
import * as customersService from "../customers/customers.service";
import * as venuesService from "../venues/venues.service";
import * as checkInsService from "./check-ins.service";
import * as membershipEndService from "./membership-end.service";
import * as membershipExpiryService from "./membership-expiry.service";
import * as membershipPlansService from "./membership-plans.service";
import * as membershipsService from "./memberships.service";

const TIME_ZONE = "Asia/Colombo";
const inDays = (days: number) => addDays(todayIn(TIME_ZONE), days);

describe("HIS-01 membership changes are recorded", () => {
  let tenant: TestTenant;
  let venueId: number;
  let planId: number;
  const frontDesk = () => tenant.frontDesk.auth;

  beforeAll(async () => {
    tenant = await createTenant();
    venueId = (await venuesService.create(tenant.owner.auth, gymInput())).id;
    planId = (await membershipPlansService.create(tenant.manager.auth, planInput(venueId))).id;
  });

  async function newCustomer(): Promise<AuthContext> {
    const phone = uniquePhone();
    const customer = await customersService.create(tenant.manager.auth, { name: "Nimal", phone });
    return { actor: "customer", tenantId: tenant.id, phone, customerId: customer.id };
  }

  const sell = async () =>
    membershipsService.create(frontDesk(), {
      planId,
      walkIn: { customerName: "Nimal", customerPhone: uniquePhone(), payment: "CASH" },
    });

  it("plan_createUpdateAndDelete_areRecordedAtItsVenue", async () => {
    const plan = await membershipPlansService.create(tenant.manager.auth, planInput(venueId));
    await membershipPlansService.update(tenant.manager.auth, plan.id, { name: "Gold" });
    await membershipPlansService.remove(tenant.manager.auth, plan.id);

    const entries = await historyOf("membership-plan", plan.id);
    expect(entries.map(({ action, venueId }) => ({ action, venueId }))).toEqual([
      { action: "membership-plan.created", venueId },
      { action: "membership-plan.updated", venueId },
      { action: "membership-plan.deleted", venueId },
    ]);
    expect(entries[1]!.changes).toEqual({ name: [plan.name, "Gold"] });
    expect(entries[2]!.changes).toEqual({ active: [true, false] });
  });

  it("boughtOnlineAndCancelledByTheCustomer_recordsTheCustomer", async () => {
    const customer = await newCustomer();
    const membership = await membershipsService.create(customer, { planId });
    await membershipsService.update(customer, membership.id, { status: "CANCELLED" });

    expect(await historyOf("membership", membership.id)).toMatchObject([
      {
        action: "membership.created",
        venueId,
        actorType: "customer",
        customerId: customer.customerId,
        changes: { status: [null, "AWAITING_PAYMENT"] },
      },
      {
        action: "membership.cancelled",
        actorType: "customer",
        changes: { status: ["AWAITING_PAYMENT", "CANCELLED"] },
      },
    ]);
  });

  it("soldAtTheDesk_recordsTheMembershipAndTheNewCustomer", async () => {
    const membership = await sell();

    expect(await historyOf("membership", membership.id)).toMatchObject([
      {
        action: "membership.created",
        userId: tenant.frontDesk.userId,
        changes: { status: [null, "ACTIVE"] },
      },
    ]);
    expect(await historyOf("customer", membership.customerId)).toHaveLength(1);
  });

  it("expire_recordsTurfTapAsWhoDidIt", async () => {
    const membership = await membershipsService.create(await newCustomer(), { planId });
    await passMembershipTimeLimit(membership.id);
    await membershipExpiryService.expire(tenant.id, membership.id);

    const [, expired] = await historyOf("membership", membership.id);
    expect(expired).toMatchObject({
      action: "membership.expired",
      actorType: "system",
      changes: { status: ["AWAITING_PAYMENT", "EXPIRED"] },
    });
  });

  it("endAndRemind_recordTurfTapAsWhoDidIt", async () => {
    const past = await sell();
    await moveMembershipDays(past.id, inDays(-30), inDays(-1));
    const endingSoon = await sell();
    await moveMembershipDays(endingSoon.id, inDays(-20), inDays(2));

    await membershipEndService.endPast();
    await membershipEndService.remindEndingSoon();

    const [, ended] = await historyOf("membership", past.id);
    expect(ended).toMatchObject({ action: "membership.ended", actorType: "system" });
    expect(ended!.changes).toEqual({ status: ["ACTIVE", "ENDED"] });
    const [, reminded] = await historyOf("membership", endingSoon.id);
    expect(reminded).toMatchObject({ action: "membership.ending-reminder-sent", venueId });
    expect(Object.keys(reminded!.changes)).toEqual(["endingReminderSentAt"]);
  });

  it("checkInAndUndo_areRecordedAtTheVenue", async () => {
    const membership = await sell();
    const checkIn = await checkInsService.create(frontDesk(), { membershipId: membership.id });
    await checkInsService.remove(frontDesk(), checkIn.id);

    expect(await historyOf("check-in", checkIn.id)).toMatchObject([
      {
        action: "check-in.created",
        venueId,
        userId: tenant.frontDesk.userId,
        changes: { membershipId: [null, membership.id] },
      },
      { action: "check-in.undone", changes: { membershipId: [membership.id, null] } },
    ]);
  });

  it("cancel_thatRollsBack_recordsNothing", async () => {
    const membership = await sell();
    await rolledBack(() =>
      membershipsService.update(frontDesk(), membership.id, {
        status: "CANCELLED",
        cancelReason: "Moved away",
      }),
    );
    expect(await historyOf("membership", membership.id)).toHaveLength(1);
  });
});
