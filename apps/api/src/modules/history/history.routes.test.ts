import { beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";

import { db } from "../../lib/db";
import { addDays, instantAt, todayIn } from "../../lib/time";
import {
  asAssistant,
  asCustomer,
  asStaff,
  call,
  createTenant,
  gymInput,
  planInput,
  resourceInput,
  type TestStaff,
  type TestTenant,
  uniquePhone,
} from "../../test/fixtures";
import { users } from "../platform/platform.tables";

const TIME_ZONE = "Asia/Colombo";
const MINUTES_PER_HOUR = 60;
const FIRST_HOUR = 6;
const ONE_SECOND_MS = 1000;
const openAllWeek = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
  weekday,
  opens: "06:00",
  closes: "23:00",
}));

type Entry = {
  action: string;
  actorType: string;
  actorName: string | null;
  actorPhone: string | null;
  reason: string | null;
};

describe("HIS-02, HIS-03 reading History", () => {
  let tenant: TestTenant;
  let venueId: number;
  let resourceId: number;
  let nextHour = FIRST_HOUR;

  const nextSlot = () =>
    instantAt(addDays(todayIn(TIME_ZONE), 2), nextHour++ * MINUTES_PER_HOUR, TIME_ZONE);

  const nameStaff = (who: TestStaff, name: string) =>
    call("PATCH", `/v1/staff/${who.staffId}`, asStaff(tenant), { name });

  async function walkIn(as = asStaff(tenant, tenant.frontDesk)) {
    const reply = await call("POST", "/v1/bookings", as, {
      resourceId,
      startsAt: nextSlot().toISOString(),
      walkIn: { customerName: "Kamala", customerPhone: uniquePhone(), payment: "PAY_LATER" },
    });
    return reply.body.data.id as number;
  }

  const historyOf = (subjectType: string, id: number, as = asStaff(tenant)) =>
    call("GET", `/v1/history?subjectType=${subjectType}&subjectId=${id}`, as);

  beforeAll(async () => {
    tenant = await createTenant();
    await nameStaff(tenant.frontDesk, "Dilani");
    await nameStaff(tenant.manager, "Ruwan");
    const as = asStaff(tenant);
    venueId = (await call("POST", "/v1/venues", as, gymInput({ openingHours: openAllWeek }))).body
      .data.id;
    resourceId = (await call("POST", "/v1/resources", as, resourceInput(venueId))).body.data.id;
  });

  it("list_ofABooking_isNewestFirstAndNamesWhoDidIt", async () => {
    const bookingId = await walkIn();
    await call("PATCH", `/v1/bookings/${bookingId}`, asStaff(tenant, tenant.manager), {
      status: "CANCELLED",
      cancelReason: "Rain",
    });

    const reply = await historyOf("booking", bookingId);

    expect(reply.status).toBe(200);
    expect(reply.body.data.content).toMatchObject([
      { action: "booking.cancelled", actorType: "staff", actorName: "Ruwan", reason: "Rain" },
      { action: "booking.created", actorType: "staff", actorName: "Dilani", reason: null },
    ]);
  });

  it("list_namesStaffByTheirNameHere_notTheirNameElsewhere", async () => {
    await db()
      .update(users)
      .set({ name: "Somebody Else" })
      .where(eq(users.id, tenant.frontDesk.userId));
    const [created] = (await historyOf("booking", await walkIn())).body.data.content as Entry[];
    expect(created).toMatchObject({ actorName: "Dilani", actorPhone: null });
  });

  it("list_ofStaffWithNoNameYet_givesTheirPhone", async () => {
    const [created] = (await historyOf("booking", await walkIn(asStaff(tenant)))).body.data
      .content as Entry[];
    expect(created).toMatchObject({ actorName: null, actorPhone: tenant.owner.phone });
  });

  it("list_ofABooking_namesTheCustomerOrTheAssistant", async () => {
    const phone = uniquePhone();
    const asNimal = asCustomer(tenant, phone);
    await call("POST", "/v1/customers", asNimal, { name: "Nimal", phone });
    const bySelf = await call("POST", "/v1/bookings", asNimal, {
      resourceId,
      startsAt: nextSlot().toISOString(),
    });
    const chatPhone = uniquePhone();
    const asChat = asAssistant(tenant, chatPhone);
    await call("POST", "/v1/customers", asChat, { name: "Saman", phone: chatPhone });
    const byAssistant = await call("POST", "/v1/bookings", asChat, {
      resourceId,
      startsAt: nextSlot().toISOString(),
    });

    const [own] = (await historyOf("booking", bySelf.body.data.id)).body.data.content as Entry[];
    const [chat] = (await historyOf("booking", byAssistant.body.data.id)).body.data
      .content as Entry[];
    expect(own).toMatchObject({ actorType: "customer", actorName: "Nimal" });
    expect(chat).toMatchObject({ actorType: "assistant", actorName: null });
  });

  it("list_ofARecord_isOpenToEveryRoleThatCanOpenIt", async () => {
    const bookingId = await walkIn();
    for (const who of [tenant.owner, tenant.manager, tenant.frontDesk]) {
      const reply = await historyOf("booking", bookingId, asStaff(tenant, who));
      expect(reply.status).toBe(200);
      expect(reply.body.data.totalElements).toBe(1);
    }
  });

  it("list_ofAPaymentAndAMembership_showsTheirOwnEntries", async () => {
    const asDesk = asStaff(tenant, tenant.frontDesk);
    const planId = (await call("POST", "/v1/membership-plans", asStaff(tenant), planInput(venueId)))
      .body.data.id;
    const membership = await call("POST", "/v1/memberships", asDesk, {
      planId,
      walkIn: { customerName: "Sunil", customerPhone: uniquePhone(), payment: "CASH" },
    });
    const payments = await call(
      "GET",
      `/v1/payments?membershipId=${membership.body.data.id}`,
      asDesk,
    );

    const ofMembership = await historyOf("membership", membership.body.data.id, asDesk);
    const ofPayment = await historyOf("payment", payments.body.data.content[0].id, asDesk);

    expect(ofMembership.body.data.content.map((entry: Entry) => entry.action)).toContain(
      "membership.created",
    );
    expect(ofPayment.body.data.content).toMatchObject([{ action: "payment.cash-recorded" }]);
  });

  it("list_ofARecordThatDoesNotExist_isNotFound", async () => {
    const reply = await historyOf("booking", 999_999_999);
    expect(reply.status).toBe(404);
    expect(reply.body.code).toBe("tt_bkg_001");
  });

  it("list_ofAKindWithoutItsOwnHistory_isRefused", async () => {
    const reply = await historyOf("venue", venueId);
    expect(reply.status).toBe(400);
    expect(reply.body.errors).toEqual([expect.objectContaining({ field: "subjectType" })]);
  });

  it("list_withARecordIdButNoKind_isRefused", async () => {
    const reply = await call("GET", `/v1/history?subjectId=${venueId}`, asStaff(tenant));
    expect(reply.status).toBe(400);
    expect(reply.body.errors).toEqual([expect.objectContaining({ field: "subjectType" })]);
  });

  it("list_isRefusedToCustomersAndTheAssistant", async () => {
    const bookingId = await walkIn();
    const phone = uniquePhone();
    for (const as of [asCustomer(tenant, phone), asAssistant(tenant, phone)]) {
      expect((await historyOf("booking", bookingId, as)).status).toBe(403);
    }
  });

  it("tenantList_isForOwnersAndManagersOnly", async () => {
    const statuses = [];
    for (const who of [tenant.owner, tenant.manager, tenant.frontDesk]) {
      statuses.push((await call("GET", "/v1/history", asStaff(tenant, who))).status);
    }
    expect(statuses).toEqual([200, 200, 403]);
  });

  it("tenantList_includesTenantWideChanges", async () => {
    const added = await call("POST", "/v1/staff", asStaff(tenant), {
      phone: uniquePhone(),
      name: "Nadeesha",
      role: "FRONT_DESK",
    });
    const reply = await call("GET", "/v1/history?subjectType=staff", asStaff(tenant));
    expect(reply.body.data.content).toContainEqual(
      expect.objectContaining({
        action: "staff.created",
        subjectId: added.body.data.id,
        venueId: null,
      }),
    );
  });

  it("tenantList_narrowsByPersonAndKindOfChange", async () => {
    const as = asStaff(tenant, tenant.manager);
    const query = `userId=${tenant.frontDesk.userId}&action=booking.created`;
    const reply = await call("GET", `/v1/history?${query}&size=100`, as);

    const entries = reply.body.data.content as Entry[];
    expect(entries.length).toBeGreaterThan(0);
    expect(new Set(entries.map((entry) => `${entry.action} ${entry.actorName}`))).toEqual(
      new Set(["booking.created Dilani"]),
    );
  });

  it("list_narrowsByDates", async () => {
    const bookingId = await walkIn();
    const [created] = (await historyOf("booking", bookingId)).body.data.content;
    const at = new Date(created.createdAt).getTime();
    const countBetween = async (from: number, to: number) => {
      const range = `from=${new Date(from).toISOString()}&to=${new Date(to).toISOString()}`;
      const path = `/v1/history?subjectType=booking&subjectId=${bookingId}&${range}`;
      return (await call("GET", path, asStaff(tenant))).body.data.totalElements;
    };

    expect(await countBetween(at, at + ONE_SECOND_MS)).toBe(1);
    expect(await countBetween(at - ONE_SECOND_MS, at)).toBe(0);
    expect(await countBetween(at + ONE_SECOND_MS, at + 2 * ONE_SECOND_MS)).toBe(0);
  });
});
