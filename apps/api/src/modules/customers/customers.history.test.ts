import { beforeAll, describe, expect, it } from "bun:test";

import {
  asCustomer,
  call,
  createTenant,
  historyOf,
  rolledBack,
  type TestTenant,
  uniquePhone,
} from "../../test/fixtures";
import * as customersService from "./customers.service";

const digitsOf = (phone: string) => phone.slice("+94".length);

describe("HIS-01 customer changes are recorded without personal values", () => {
  let tenant: TestTenant;
  beforeAll(async () => {
    tenant = await createTenant();
  });

  it("create_onThePortal_recordsTheCustomerAsWhoDidIt", async () => {
    const phone = uniquePhone();
    const reply = await call("POST", "/v1/customers", asCustomer(tenant, phone), {
      name: "Nimal Perera",
      phone,
    });

    expect(await historyOf("customer", reply.body.data.id)).toMatchObject([
      {
        tenantId: tenant.id,
        venueId: null,
        action: "customer.created",
        actorType: "customer",
        changes: { name: "changed", phone: "changed" },
      },
    ]);
  });

  it("update_nameAndPhone_keepsNeitherValue", async () => {
    const oldPhone = uniquePhone();
    const newPhone = uniquePhone();
    const customer = await customersService.create(tenant.owner.auth, {
      name: "Nimal Perera",
      phone: oldPhone,
    });
    await customersService.update(tenant.frontDesk.auth, customer.id, {
      name: "Nimal Silva",
      phone: newPhone,
    });

    const entries = await historyOf("customer", customer.id);
    expect(entries[1]).toMatchObject({
      action: "customer.updated",
      userId: tenant.frontDesk.userId,
      changes: { name: "changed", phone: "changed" },
    });
    const saved = JSON.stringify(entries);
    for (const kept of [digitsOf(oldPhone), digitsOf(newPhone), "Nimal"])
      expect(saved).not.toContain(kept);
  });

  it("findOrCreateByPhone_recordsOnlyTheFirstTime", async () => {
    const phone = uniquePhone();
    const first = await customersService.findOrCreateByPhone(tenant.owner.auth, phone, "Kamal");
    await customersService.findOrCreateByPhone(tenant.owner.auth, phone, "Kamal");
    expect((await historyOf("customer", first.id)).map((entry) => entry.action)).toEqual([
      "customer.created",
    ]);
  });

  it("update_thatRollsBack_recordsNothing", async () => {
    const customer = await customersService.create(tenant.owner.auth, {
      name: "Sunil",
      phone: uniquePhone(),
    });
    await rolledBack(() => customersService.update(tenant.owner.auth, customer.id, { name: "X" }));
    expect(await historyOf("customer", customer.id)).toHaveLength(1);
  });
});
