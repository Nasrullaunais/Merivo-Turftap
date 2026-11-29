import { readFileSync } from "node:fs";

import type { APIRequestContext } from "@playwright/test";

import { API_URL } from "./settings";

const TENANT_SLUG = "demo";
export const RECEIPT_FILE = `${import.meta.dirname}/../apps/api/src/adapters/receipt-reader/gemini/samples/transfer-app.png`;

/** Calls the API the way the portal does, as the customer with this phone. */
function asCustomer(request: APIRequestContext, phone: string) {
  const headers = { Authorization: `Bearer fake:${phone}`, "X-Tenant-Slug": TENANT_SLUG };
  return async <T>(path: string, options: Parameters<APIRequestContext["post"]>[1]) => {
    const reply = await request.post(`${API_URL}${path}`, { ...options, headers });
    if (!reply.ok()) throw new Error(`POST ${path}: ${reply.status()} ${await reply.text()}`);
    return ((await reply.json()) as { data: T }).data;
  };
}

const VENUE_TIME_ZONE = "Asia/Colombo";
const COLOMBO_UTC_OFFSET = "+05:30";

/** A time on the venues' clock, some days from today: `venueTime(1, "18:00")` is tomorrow at 6 pm. */
export function venueTime(daysFromToday: number, time: string): Date {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: VENUE_TIME_ZONE });
  const day = new Date(`${today}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + daysFromToday);
  return new Date(`${day.toISOString().slice(0, 10)}T${time}:00${COLOMBO_UTC_OFFSET}`);
}

export async function resourceId(request: APIRequestContext, name: string): Promise<number> {
  const reply = await request.get(`${API_URL}/v1/resources?size=100`, {
    headers: { "X-Tenant-Slug": TENANT_SLUG },
  });
  if (!reply.ok()) throw new Error(`GET /v1/resources: ${reply.status()} ${await reply.text()}`);
  const { data } = (await reply.json()) as { data: { content: { id: number; name: string }[] } };
  const found = data.content.find((resource) => resource.name === name);
  if (!found) throw new Error(`No resource named ${name}`);
  return found.id;
}

/** A customer books a time and sends the receipt for it, as on the portal (PAY-02). */
export async function bookingWithReceipt(
  request: APIRequestContext,
  booking: { phone: string; name: string; resourceId: number; startsAt: Date },
) {
  const post = asCustomer(request, booking.phone);
  await post("/v1/customers", { data: { phone: booking.phone, name: booking.name } });
  const { id: bookingId } = await post<{ id: number }>("/v1/bookings", {
    data: { resourceId: booking.resourceId, startsAt: booking.startsAt.toISOString() },
  });
  const file = await post<{ id: number }>("/v1/files", {
    multipart: {
      purpose: "RECEIPT",
      file: { name: "receipt.png", mimeType: "image/png", buffer: readFileSync(RECEIPT_FILE) },
    },
  });
  await post("/v1/payments", { data: { kind: "TRANSFER", bookingId, fileId: file.id } });
  return bookingId;
}

const FRONT_DESK_PHONE = "+94770000003";

/** Calls the API the way the console does, as the seeded Front Desk. */
async function asFrontDesk(request: APIRequestContext) {
  const signIn = { Authorization: `Bearer fake:${FRONT_DESK_PHONE}` };
  const me = await request.get(`${API_URL}/v1/me`, { headers: signIn });
  const { data } = (await me.json()) as { data: { tenants: { id: number; slug: string }[] } };
  const tenant = data.tenants.find((each) => each.slug === TENANT_SLUG)!;
  const headers = { ...signIn, "X-Tenant-Id": String(tenant.id) };
  return async <T>(method: "GET" | "POST", path: string, body?: unknown) => {
    const reply = await request.fetch(`${API_URL}${path}`, { method, headers, data: body });
    if (!reply.ok()) throw new Error(`${method} ${path}: ${reply.status()} ${await reply.text()}`);
    return ((await reply.json()) as { data: T }).data;
  };
}

/**
 * BKG-04: a walk-in on the resource's first free start still ahead today, to be paid later,
 * so it leaves a Balance. Nothing when no start is left today.
 */
export async function payLaterWalkInToday(
  request: APIRequestContext,
  walkIn: { resourceId: number; phone: string; name: string },
) {
  const call = await asFrontDesk(request);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: VENUE_TIME_ZONE });
  const slots = await call<{ content: { startsAt: string }[] }>(
    "GET",
    `/v1/availability?date=${today}&resourceId=${walkIn.resourceId}&free=true&size=100`,
  );
  const start = slots.content.find((slot) => Date.parse(slot.startsAt) > Date.now());
  if (!start) return undefined;
  return call<{ id: number }>("POST", "/v1/bookings", {
    resourceId: walkIn.resourceId,
    startsAt: start.startsAt,
    walkIn: { customerName: walkIn.name, customerPhone: walkIn.phone, payment: "PAY_LATER" },
  });
}
