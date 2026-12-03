import { beforeAll, describe, expect, it } from "bun:test";
import { z } from "zod";

import { asStaff, call, createTenant, type TestTenant, venueInput } from "../../test/fixtures";
import { defineResource, MAX_JSON_BODY_BYTES } from "./define-resource";

const Thing = z.object({ id: z.number() }).meta({ id: "TestThing" });

describe("defineResource", () => {
  it("refusesAnOperationWhoseServiceFunctionIsMissing", () => {
    expect(() =>
      defineResource({
        name: "things",
        operations: ["get", "delete"],
        schemas: { item: Thing },
        service: { get: async () => ({ id: 1 }) } as never,
      }),
    ).toThrow("service has no remove()");
  });

  it("refusesAFilterNamedLikeAPagingParameter", () => {
    expect(() =>
      defineResource({
        name: "things",
        operations: ["list"],
        schemas: { item: Thing, filters: z.object({ page: z.string().optional() }) },
        sort: { fields: ["id"], default: "id,asc" },
        service: {
          list: async () => ({ content: [], page: 0, size: 1, totalElements: 0, totalPages: 0 }),
        },
      }),
    ).toThrow("filters may not be called page");
  });
});

describe("JSON body size", () => {
  let tenant: TestTenant;
  let venueId: number;
  const padded = (body: object) => ({ ...body, padding: "x".repeat(MAX_JSON_BODY_BYTES) });

  beforeAll(async () => {
    tenant = await createTenant();
    venueId = (await call("POST", "/v1/venues", asStaff(tenant), venueInput())).body.data.id;
  });

  it("create_refusesABodyOverTheLimit_andSavesNothing", async () => {
    const name = `Too big ${crypto.randomUUID()}`;
    const reply = await call("POST", "/v1/venues", asStaff(tenant), padded(venueInput({ name })));
    expect(reply).toMatchObject({ status: 413, body: { code: "tt_htt_413" } });
    const venues = await call("GET", "/v1/venues?size=100", asStaff(tenant));
    expect(venues.body.data.content.map((v: { name: string }) => v.name)).not.toContain(name);
  });

  it("update_refusesABodyOverTheLimit", async () => {
    const reply = await call("PATCH", `/v1/venues/${venueId}`, asStaff(tenant), padded({}));
    expect(reply).toMatchObject({ status: 413, body: { code: "tt_htt_413" } });
  });

  it("create_acceptsAnUnknownFieldUnderTheLimit", async () => {
    const small = { ...venueInput(), padding: "x".repeat(MAX_JSON_BODY_BYTES / 2) };
    expect((await call("POST", "/v1/venues", asStaff(tenant), small)).status).toBe(201);
  });
});
