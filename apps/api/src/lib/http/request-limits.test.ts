import { afterEach, beforeAll, describe, expect, it, setSystemTime } from "bun:test";

import { createApp } from "../../app";
import {
  asAssistant,
  asCustomer,
  asStaff,
  callerFor,
  createTenant,
  type TestTenant,
  uniquePhone,
} from "../../test/fixtures";

const LIMIT = 2;
const ONE_MINUTE_MS = 60_000;

describe("D-105 request limits", () => {
  let tenant: TestTenant;
  const freshApp = () =>
    callerFor(
      createApp({ requestLimits: { person: LIMIT, customerPhone: LIMIT, address: LIMIT } }),
    );
  const from = (address: string) => ({ "X-Forwarded-For": address });

  beforeAll(async () => {
    tenant = await createTenant();
  });

  afterEach(() => setSystemTime());

  async function statuses(send: () => Promise<{ status: number }>, times = LIMIT + 1) {
    const seen: number[] = [];
    for (let i = 0; i < times; i++) seen.push((await send()).status);
    return seen;
  }

  it("limit_refusesASignedInPersonPastTheLimit_withRetryAfter", async () => {
    const call = freshApp();
    expect(await statuses(() => call("GET", "/v1/venues", asStaff(tenant)))).toEqual([
      200, 200, 429,
    ]);
    const refused = await call("GET", "/v1/venues", asStaff(tenant));
    expect(refused.body).toMatchObject({ status: 429, code: "tt_htt_429" });
    expect(Number(refused.headers.get("Retry-After"))).toBeGreaterThan(0);
  });

  it("limit_countsEachPersonOnItsOwn_whateverTheirAddress", async () => {
    const call = freshApp();
    const shared = from("203.0.113.5");
    await statuses(() => call("GET", "/v1/venues", asStaff(tenant), undefined, shared), LIMIT);
    const customer = asCustomer(tenant, uniquePhone());
    expect((await call("GET", "/v1/bookings", customer, undefined, shared)).status).toBe(200);
    expect(
      (await call("GET", "/v1/venues", { tenantSlug: tenant.slug }, undefined, shared)).status,
    ).toBe(200);
  });

  it("limit_countsTheAssistantPerCustomerPhone", async () => {
    const call = freshApp();
    const first = asAssistant(tenant, uniquePhone());
    expect(await statuses(() => call("GET", "/v1/venues", first))).toEqual([200, 200, 429]);
    expect((await call("GET", "/v1/venues", asAssistant(tenant, uniquePhone()))).status).toBe(200);
  });

  it("limit_countsSignedOutCallersPerAddress", async () => {
    const call = freshApp();
    const portal = { tenantSlug: tenant.slug };
    const send = () => call("GET", "/v1/venues", portal, undefined, from("203.0.113.7"));
    expect(await statuses(send)).toEqual([200, 200, 429]);
    expect((await call("GET", "/v1/venues", portal, undefined, from("203.0.113.8"))).status).toBe(
      200,
    );
  });

  it("limit_countsFailedSignInsAgainstTheAddress", async () => {
    const call = freshApp();
    const address = from("203.0.113.9");
    const badToken = { Authorization: "Bearer not-a-real-token" };
    const send = () =>
      call("GET", "/v1/venues", { tenantSlug: tenant.slug }, undefined, {
        ...address,
        ...badToken,
      });
    expect(await statuses(send)).toEqual([401, 401, 429]);
  });

  it("limit_allowsRequestsAgainAfterAMinute", async () => {
    const call = freshApp();
    await statuses(() => call("GET", "/v1/venues", asStaff(tenant)));
    setSystemTime(new Date(Date.now() + ONE_MINUTE_MS));
    expect((await call("GET", "/v1/venues", asStaff(tenant))).status).toBe(200);
  });
});
