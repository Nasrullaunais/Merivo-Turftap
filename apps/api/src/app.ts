import { ErrorReply } from "@turftap/contract";
import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { cors } from "hono/cors";

import { auth0Hooks } from "./hooks/auth0";
import { config } from "./lib/config";
import { db } from "./lib/db";
import type { AppEnv } from "./lib/http/env";
import { ok } from "./lib/http/envelope";
import { onError, onNotFound } from "./lib/http/error-handler";
import { requestContext } from "./lib/http/request-context";
import {
  REQUEST_LIMITS_PER_MINUTE,
  type RequestLimits,
  requestLimiter,
} from "./lib/http/request-limits";
import { refuseChangesWhenOff, resolveCaller } from "./modules/platform/platform.service";
import { RESOURCES } from "./resources";

// Jobs only get a queue and a worker if loaded before startJobs(); no route loads this one.
import "./modules/notifications/notifications.jobs";

// Registers ErrorReply in the schema list, so OpenAPI includes it even before any route uses it.
void ErrorReply;

/** `requestLimits: false` turns the limits off; the test suite does, except where it tests them. */
export function createApp({
  requestLimits = config.requestLimits ? REQUEST_LIMITS_PER_MINUTE : false,
}: { requestLimits?: RequestLimits | false } = {}) {
  const app = new Hono<AppEnv>();
  const countRequest = requestLimits ? requestLimiter(requestLimits) : () => undefined;
  app.use(requestContext);
  app.use(
    "/v1/*",
    cors({
      origin: config.corsOrigins,
      allowHeaders: [
        "Authorization",
        "Content-Type",
        "X-Tenant-Id",
        "X-Tenant-Slug",
        "X-Request-Id",
      ],
      allowMethods: ["GET", "POST", "PATCH", "DELETE"],
      exposeHeaders: ["X-Request-Id"],
    }),
  );
  app.use("/v1/*", async (c, next) => {
    const headers = {
      authorization: c.req.header("Authorization"),
      tenantId: c.req.header("X-Tenant-Id"),
      tenantSlug: c.req.header("X-Tenant-Slug"),
      customerPhone: c.req.header("X-Customer-Phone"),
    };
    const caller = await resolveCaller(headers).catch((error: unknown) => {
      countRequest(c);
      throw error;
    });
    countRequest(c, caller);
    if (c.req.method !== "GET") await refuseChangesWhenOff(caller);
    c.set("caller", caller);
    c.set("callerNow", () => resolveCaller(headers, { fresh: true }));
    await next();
  });

  for (const resource of RESOURCES) app.route(`/v1/${resource.name}`, resource.routes);
  app.route("/hooks/auth0", auth0Hooks);

  app.get("/health", (c) => ok(c, { process: "up" }));
  app.get("/health/ready", async (c) => {
    await db().execute(sql`select 1`);
    return ok(c, { database: "up" });
  });

  app.onError(onError);
  app.notFound(onNotFound);
  return app;
}
