import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { z } from "zod";

import type { AuthContext, Caller } from "../auth/context";
import { config } from "../config";
import { AppError, httpErrors } from "../errors";
import type { AppEnv } from "../http/env";
import { describeStream } from "./openapi";
import type { Resource, StreamDefinition } from "./types";

// Bun closes a connection that sends nothing for 10 seconds, so a quiet stream says something sooner.
const HEARTBEAT_MS = 8_000;
// D-103: access is checked again as often as the access cache forgets it; with no cache, every heartbeat.
const ACCESS_CHECK_MS = config.auth.cacheSeconds * 1000;

function staffOnly(caller: Caller): AuthContext {
  if (caller.actor === "public") throw httpErrors.notSignedIn();
  if (caller.actor !== "staff" && caller.actor !== "platform_admin") throw httpErrors.notAllowed();
  if (caller.tenantId === undefined) throw httpErrors.tenantMissing();
  return { ...caller, tenantId: caller.tenantId };
}

const venuesOf = (caller: Caller) => caller.venueIds?.toSorted((a, b) => a - b).join() ?? "all";

/** SIG-04, SIG-06: the caller may still see what the stream was opened for, no more and no less. */
async function sameAccess(opened: AuthContext, callerNow: () => Promise<Caller>) {
  try {
    const now = await callerNow();
    return (
      now.actor === opened.actor &&
      now.tenantId === opened.tenantId &&
      now.role === opened.role &&
      venuesOf(now) === venuesOf(opened)
    );
  } catch (error) {
    if (error instanceof AppError) return false;
    throw error;
  }
}

/**
 * One GET at /v1/<name> that stays open and pushes each item as a Server-Sent Event, for staff
 * of the chosen tenant. The service decides which items the caller may see. The stream closes
 * once the caller's access changes, and the console reconnects with the new access, or is refused.
 */
export function defineStream<Item extends z.ZodType>(def: StreamDefinition<Item>): Resource {
  const routes = new Hono<AppEnv>().get("/", (c) => {
    const auth = staffOnly(c.get("caller"));
    const callerNow = c.get("callerNow");
    return streamSSE(c, async (stream) => {
      const unsubscribe = def.service.subscribe(auth, (item) => {
        void stream.writeSSE({ data: JSON.stringify(z.encode(def.schemas.item, item)) });
      });
      const closed = new Promise<void>((resolve) => stream.onAbort(resolve));
      let checkedAt = Date.now();
      try {
        while (!stream.aborted) {
          await Promise.race([stream.sleep(HEARTBEAT_MS), closed]);
          if (stream.aborted) break;
          if (Date.now() - checkedAt >= ACCESS_CHECK_MS) {
            checkedAt = Date.now();
            if (!(await sameAccess(auth, callerNow))) break;
          }
          await stream.write(": heartbeat\n\n");
        }
      } finally {
        unsubscribe();
      }
    });
  });
  return { name: def.name, routes, openapi: () => describeStream(def) };
}
