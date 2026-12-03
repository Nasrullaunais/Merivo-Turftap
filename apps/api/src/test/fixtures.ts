import {
  type CreateMembershipPlan,
  type CreatePriceRule,
  type CreateResource,
  CreateVenue,
  type HistorySubjectType,
} from "@turftap/contract";
import { and, eq, sql } from "drizzle-orm";
import type { z } from "zod";

import { fakeTokenFor } from "../adapters/auth-provider/fake/fake-auth-provider";
import { createApp } from "../app";
import type { AuthContext, StaffRole } from "../lib/auth/context";
import { config } from "../lib/config";
import { db, transaction } from "../lib/db";
import { bookings } from "../modules/bookings/bookings.tables";
import { historyEntries } from "../modules/history/history.tables";
import { memberships } from "../modules/memberships/memberships.tables";
import { payments } from "../modules/payments/payments.tables";
import { type MessageData, sendMessage } from "../modules/notifications/notifications.jobs";
import { tenants, users } from "../modules/platform/platform.tables";
import * as whatsappNumbersService from "../modules/platform/whatsapp-numbers.service";
import { staff } from "../modules/staff/staff.tables";
import { testPorts } from "./ports";

const PHONE_DIGITS = 7;
let phonesHandedOut = 0;

/** A phone number no other test in this run uses. Tests that type a number use other prefixes. */
export const uniquePhone = () => `+9470${String(++phonesHandedOut).padStart(PHONE_DIGITS, "0")}`;

export type TestStaff = { phone: string; userId: number; staffId: number; auth: AuthContext };

/** A new tenant, with one staff member per role. */
export async function createTenant() {
  const slug = `t-${crypto.randomUUID().slice(0, 8)}`;
  const [tenant] = await db()
    .insert(tenants)
    .values({ slug, name: `Tenant ${slug}` })
    .returning();
  const tenantId = tenant!.id;

  const addStaff = async (role: StaffRole): Promise<TestStaff> => {
    const phone = uniquePhone();
    const [user] = await db().insert(users).values({ phone }).returning();
    const [row] = await db().insert(staff).values({ tenantId, userId: user!.id, role }).returning();
    return {
      phone,
      userId: user!.id,
      staffId: row!.id,
      auth: { actor: "staff", tenantId, userId: user!.id, role },
    };
  };

  return {
    id: tenantId,
    slug,
    owner: await addStaff("OWNER"),
    manager: await addStaff("MANAGER"),
    frontDesk: await addStaff("FRONT_DESK"),
    publicAuth: { actor: "public", tenantId } satisfies AuthContext,
  };
}

export type TestTenant = Awaited<ReturnType<typeof createTenant>>;

/** A valid venue, with the defaults CreateVenue fills in, so services can take it as it is. */
export const venueInput = (overrides: Partial<z.input<typeof CreateVenue>> = {}): CreateVenue =>
  CreateVenue.parse({
    name: `Arena ${crypto.randomUUID().slice(0, 6)}`,
    address: "12 Galle Road, Colombo 03",
    phone: "+94112345678",
    openingHours: [{ weekday: 1, opens: "06:00", closes: "23:00" }],
    ...overrides,
  });

/** VEN-08: only a venue with a gym sells Membership Plans. */
export const gymInput = (overrides: Partial<z.input<typeof CreateVenue>> = {}) =>
  venueInput({ hasGym: true, ...overrides });

export const resourceInput = (
  venueId: number,
  overrides: Partial<CreateResource> = {},
): CreateResource => ({
  venueId,
  name: `Court ${crypto.randomUUID().slice(0, 6)}`,
  type: "FUTSAL_COURT",
  slotMinutes: 60,
  startIntervalMinutes: 30,
  price: { amount: 250_000, currency: "LKR" },
  ...overrides,
});

export const priceRuleInput = (
  resourceId: number,
  overrides: Partial<CreatePriceRule> = {},
): CreatePriceRule => ({
  resourceId,
  weekdays: [6, 7],
  startTime: "18:00",
  endTime: "22:00",
  price: { amount: 400_000, currency: "LKR" },
  ...overrides,
});

export const planInput = (
  venueId: number,
  overrides: Partial<CreateMembershipPlan> = {},
): CreateMembershipPlan => ({
  venueId,
  name: `Gym ${crypto.randomUUID().slice(0, 6)}`,
  lengthCount: 1,
  lengthUnit: "MONTHS",
  price: { amount: 500_000, currency: "LKR" },
  ...overrides,
});

const app = createApp();

type As = {
  phone?: string;
  tenantId?: number;
  tenantSlug?: string;
  assistantKey?: string;
  customerPhone?: string;
};

function headersFor(as: As): Record<string, string> {
  const headers: Record<string, string> = {};
  if (as.phone) headers.Authorization = `Bearer ${fakeTokenFor(as.phone)}`;
  if (as.assistantKey) headers.Authorization = `Assistant ${as.assistantKey}`;
  if (as.tenantId !== undefined) headers["X-Tenant-Id"] = String(as.tenantId);
  if (as.tenantSlug) headers["X-Tenant-Slug"] = as.tenantSlug;
  if (as.customerPhone) headers["X-Customer-Phone"] = as.customerPhone;
  return headers;
}

/** Sends requests through `through`, signed in with the fake auth provider. */
export function callerFor(through: ReturnType<typeof createApp>) {
  return async (
    method: string,
    path: string,
    as: As = {},
    body?: unknown,
    extraHeaders: Record<string, string> = {},
  ) => {
    const headers = { ...headersFor(as), ...extraHeaders };
    const isForm = body instanceof FormData;
    if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";
    const response = await through.request(path, {
      method,
      headers,
      body: body === undefined || isForm || typeof body === "string" ? body : JSON.stringify(body),
    });
    return {
      status: response.status,
      headers: response.headers,
      // oxlint-disable-next-line typescript/no-explicit-any -- tests read whatever the reply holds
      body: (await response.json()) as any,
    };
  };
}

/** Sends a request through the whole app, signed in with the fake auth provider. */
export const call = callerFor(app);

const EVENT_WAIT_MS = 2_000;

/**
 * Opens GET /v1/events. `next()` gives the next event's data, skipping heartbeats, and fails if
 * none comes soon. Call `close()` when done, as a browser leaving the page would.
 */
export async function openEvents(as: As) {
  const response = await app.request("/v1/events", { headers: headersFor(as) });
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  async function next(): Promise<unknown> {
    for (;;) {
      const end = buffer.indexOf("\n\n");
      if (end >= 0) {
        const message = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        const data = message.split("\n").find((line) => line.startsWith("data: "));
        if (data) return JSON.parse(data.slice("data: ".length));
        continue;
      }
      const timeout = Bun.sleep(EVENT_WAIT_MS).then(() => "timeout" as const);
      const read = await Promise.race([reader.read(), timeout]);
      if (read === "timeout") throw new Error(`No event within ${EVENT_WAIT_MS} ms`);
      if (read.done) throw new Error("The event stream ended");
      buffer += read.value;
    }
  }
  return { status: response.status, response, next, close: () => reader.cancel() };
}

/** SIG-06: has the tenant's Owner limit this staff member to these venues. */
export async function limitToVenues(tenant: TestTenant, who: TestStaff, venueIds: number[]) {
  const body = { allVenues: false, venueIds };
  const reply = await call("PATCH", `/v1/staff/${who.staffId}`, asStaff(tenant), body);
  if (reply.status !== 200) throw new Error(`Could not limit staff: ${JSON.stringify(reply.body)}`);
}

const JPEG_START = [0xff, 0xd8, 0xff, 0xe0];
const PNG_START = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const FAKE_IMAGE_BYTES = 2048;

/** Bytes that start like a real JPG or PNG, which is all the API looks at. */
export function imageBytes(kind: "jpg" | "png" = "jpg", size = FAKE_IMAGE_BYTES) {
  const bytes = new Uint8Array(size);
  bytes.set(kind === "jpg" ? JPEG_START : PNG_START);
  return bytes;
}

export function uploadForm(bytes: Uint8Array, purpose = "PHOTO", type = "image/jpeg") {
  const form = new FormData();
  form.append("file", new File([bytes], "court.jpg", { type }));
  form.append("purpose", purpose);
  return form;
}

/** Uploads a photo file and returns its id, ready to be attached with POST /v1/photos. */
export async function uploadPhotoFile(as: As) {
  const reply = await call("POST", "/v1/files", as, uploadForm(imageBytes()));
  if (reply.status !== 201) throw new Error(`Upload failed: ${JSON.stringify(reply.body)}`);
  return reply.body.data.id as number;
}

export const asStaff = (tenant: TestTenant, who: TestStaff = tenant.owner): As => ({
  phone: who.phone,
  tenantId: tenant.id,
});

/** Signed in on the tenant's Customer Portal. */
export const asCustomer = (tenant: TestTenant, phone: string): As => ({
  phone,
  tenantSlug: tenant.slug,
});

/** The Assistant acting for the customer with this WhatsApp number. */
export const asAssistant = (tenant: TestTenant, customerPhone: string): As => ({
  assistantKey: config.auth.assistantApiKey,
  tenantId: tenant.id,
  customerPhone,
});

export async function turnOff(tenant: TestTenant) {
  await db().update(tenants).set({ active: false }).where(eq(tenants.id, tenant.id));
}

const META_ID_DIGITS = 15;

/** A made-up Meta phone number id, digits only like the real ones. */
export const uniquePhoneNumberId = () =>
  String(crypto.getRandomValues(new BigUint64Array(1))[0]).slice(0, META_ID_DIGITS);

/** PLA-02: links a new WhatsApp number to the tenant, the way `bun run whatsapp:link` does. */
export function linkWhatsAppNumber(tenant: TestTenant) {
  return whatsappNumbersService.link({
    tenantSlug: tenant.slug,
    phoneNumberId: uniquePhoneNumberId(),
    phone: uniquePhone(),
  });
}

/** AST-07: the customer messages queued for this customer and not yet sent. */
export async function queuedMessagesFor(customerId: number) {
  const { rows } = await db().execute(
    sql`select data from pgboss.job where name = 'send-message' and (data->>'customerId')::int = ${customerId}`,
  );
  return rows.map((row) => row.data as MessageData);
}

/** Runs the message jobs queued for this customer, as the job worker would. */
export async function sendQueuedMessages(customerId: number) {
  for (const data of await queuedMessagesFor(customerId)) await sendMessage(data);
}

export const messagesTo = (phone: string) =>
  testPorts.messaging.sent.filter((message) => message.to === phone);

/** Moves the booking's Payment Time Limit into the past, so its expiry job finds it due. */
export async function passTimeLimit(bookingId: number) {
  await db()
    .update(bookings)
    .set({ expiresAt: sql`now() - interval '1 second'` })
    .where(eq(bookings.id, bookingId));
}

/** Moves the membership's Payment Time Limit into the past, so its expiry job finds it due. */
export async function passMembershipTimeLimit(membershipId: number) {
  await db()
    .update(memberships)
    .set({ expiresAt: sql`now() - interval '1 second'` })
    .where(eq(memberships.id, membershipId));
}

/** Moves a membership's days, so one sold today can be made to have started and ended earlier. */
export async function moveMembershipDays(membershipId: number, startsOn: string, endsOn: string) {
  await db().update(memberships).set({ startsOn, endsOn }).where(eq(memberships.id, membershipId));
}

/** Moves when a payment was sent or decided, so Summaries can be tested on chosen days. */
export async function movePaymentTimes(
  paymentId: number,
  times: { createdAt?: Date; decidedAt?: Date },
) {
  await db().update(payments).set(times).where(eq(payments.id, paymentId));
}

/** HIS-01: the History of one record, oldest first. */
export function historyOf(subjectType: HistorySubjectType, subjectId: number) {
  return db()
    .select()
    .from(historyEntries)
    .where(
      and(eq(historyEntries.subjectType, subjectType), eq(historyEntries.subjectId, subjectId)),
    )
    .orderBy(historyEntries.id);
}

const LATER_STEP_FAILED = new Error("A later step of the same save failed");

/** Runs `save` in a transaction that a later step then fails, so everything it saved rolls back. */
export async function rolledBack(save: () => Promise<unknown>) {
  const failure = await transaction(async () => {
    await save();
    throw LATER_STEP_FAILED;
  }).catch((error: unknown) => error);
  if (failure !== LATER_STEP_FAILED) throw failure;
}
