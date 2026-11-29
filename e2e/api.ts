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
