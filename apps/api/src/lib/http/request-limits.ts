import type { Context } from "hono";

import type { Caller } from "../auth/context";
import { httpErrors } from "../errors";

/** How many requests each kind of caller may make per minute (D-105). */
export type RequestLimits = { person: number; customerPhone: number; address: number };

/** One busy console makes about 240 a minute, and staff may share a sign-in on a few devices. */
export const REQUEST_LIMITS_PER_MINUTE: RequestLimits = {
  person: 1200,
  customerPhone: 120,
  address: 1200,
};

const WINDOW_MS = 60_000;
const MS_PER_SECOND = 1000;

type Bucket = { kind: keyof RequestLimits; key: string };
type Count = { used: number; resetsAt: number };

/** Signed-in people count as themselves, the Assistant per customer, and everyone else per address. */
function bucketOf(caller: Caller | undefined, address: string): Bucket | undefined {
  if (caller?.actor === "assistant") {
    return caller.phone ? { kind: "customerPhone", key: `phone:${caller.phone}` } : undefined;
  }
  if (caller?.userId !== undefined) return { kind: "person", key: `person:${caller.userId}` };
  return { kind: "address", key: `address:${address}` };
}

/** Caddy sets X-Forwarded-For to the visitor's address; without Caddy, the socket's address. */
function addressOf(c: Context): string {
  const forwarded = c.req.header("X-Forwarded-For")?.split(",").at(-1)?.trim();
  if (forwarded) return forwarded;
  const server = c.env as { requestIP?: (request: Request) => { address: string } | null };
  return server?.requestIP?.(c.req.raw)?.address ?? "unknown";
}

/** Counts requests in memory, so the counts live in one API process only, like live updates. */
export function requestLimiter(limits: RequestLimits) {
  const counts = new Map<string, Count>();
  let nextSweep = 0;

  /** `caller` is missing when the sign-in failed: that request counts against its address. */
  return function count(c: Context, caller?: Caller) {
    const bucket = bucketOf(caller, addressOf(c));
    if (!bucket) return;
    const now = Date.now();
    if (now >= nextSweep) {
      for (const [key, old] of counts) if (old.resetsAt <= now) counts.delete(key);
      nextSweep = now + WINDOW_MS;
    }
    let current = counts.get(bucket.key);
    if (!current || current.resetsAt <= now) {
      current = { used: 0, resetsAt: now + WINDOW_MS };
      counts.set(bucket.key, current);
    }
    current.used += 1;
    if (current.used > limits[bucket.kind]) {
      throw httpErrors.tooManyRequests(Math.ceil((current.resetsAt - now) / MS_PER_SECOND));
    }
  };
}
