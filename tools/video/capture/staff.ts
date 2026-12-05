// The owner's side: the Staff Console, and the WhatsApp message the live system sends customers.
import { SQL } from "bun";

import { TEMPLATE_WORDING } from "../../../apps/api/src/adapters/messaging-channel/whatsapp-cloud/whatsapp-cloud-templates";
import type { WhatsAppTemplate } from "../../../apps/api/src/ports/messaging-channel";
import { API_URL, OWNER_PHONE, TENANT_SLUG } from "../../demo/settings";
import { BUSINESS_ID } from "./chat";
import type { Take } from "./recorder";

const CONSOLE_URL = "http://localhost:5174";
export const DEMO_DATABASE = "turftap_demo";
const N8N_DATABASE = "n8n";
const MESSAGE_TIMEOUT_MS = 15_000;
const PAGE_SETTLE_MS = 1_500;

/** Signs in as the Owner before recording starts, so the video opens on `path`. */
export async function openConsole(take: Take, path: string) {
  const { page } = take;
  await page.goto(CONSOLE_URL);
  await page.getByLabel("Phone number").fill(OWNER_PHONE);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(`${CONSOLE_URL}/`);
  await page.goto(`${CONSOLE_URL}${path}`);
  // Live updates keep a connection open, so the network never goes idle.
  await page.getByRole("heading").first().waitFor();
  await page.waitForTimeout(PAGE_SETTLE_MS);
  return page;
}

export function database(name: string) {
  const url = new URL(process.env.DATABASE_URL!);
  url.pathname = `/${name}`;
  return new SQL(url.toString());
}

type QueuedMessage = { template: WhatsAppTemplate; values: string[]; customerId: number };

/**
 * The demo doesn't send WhatsApp messages, so this reads the one the API queued after `since`
 * and puts its real wording in the chat emulator, as Meta would deliver it.
 */
export async function deliverQueuedMessage(since: Date, toPhone: string) {
  const demo = database(DEMO_DATABASE);
  const deadline = Date.now() + MESSAGE_TIMEOUT_MS;
  let queued: QueuedMessage | undefined;
  while (!queued && Date.now() < deadline) {
    [queued] = await demo`
      SELECT data FROM pgboss.job
      WHERE name = 'send-message' AND created_on > ${since}
      ORDER BY created_on DESC LIMIT 1`.then((rows: { data: QueuedMessage }[]) =>
      rows.map((r) => r.data),
    );
    if (!queued) await Bun.sleep(250);
  }
  await demo.close();
  if (!queued) throw new Error("The API queued no message for the customer");

  const text = queued.values.reduce(
    (wording, value, i) => wording.replaceAll(`{{${i + 1}}}`, value),
    TEMPLATE_WORDING[queued.template].text,
  );
  const n8n = database(N8N_DATABASE);
  await n8n`
    INSERT INTO fake_meta_messages (message_id, phone_number_id, to_wa_id, body)
    VALUES (${`wamid.video-${crypto.randomUUID()}`}, ${BUSINESS_ID}, ${toPhone.replace(/\D/g, "")}, ${text})`;
  await n8n.close();
  return text;
}

async function asCustomer<T>(
  phone: string,
  method: string,
  path: string,
  body?: object | FormData,
) {
  const headers: Record<string, string> = {
    Authorization: `Bearer fake:${phone}`,
    "X-Tenant-Slug": TENANT_SLUG,
  };
  if (body && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  const reply = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body instanceof FormData ? body : body && JSON.stringify(body),
  });
  if (!reply.ok) throw new Error(`${method} ${path}: ${reply.status} ${await reply.text()}`);
  return ((await reply.json()) as { data: T }).data;
}

/** Books a slot for a customer through the API and sends `receipt` for it, as the portal would. */
export async function bookAndSendReceipt(
  customer: { name: string; phone: string },
  slot: { resourceId: number; startsAt: Date },
  receipt: string,
) {
  const { phone, name } = customer;
  await asCustomer(phone, "POST", "/v1/customers", { phone, name }).catch(() => undefined);
  const booking = await asCustomer<{ id: number }>(phone, "POST", "/v1/bookings", {
    resourceId: slot.resourceId,
    startsAt: slot.startsAt.toISOString(),
    slots: 1,
  });
  const form = new FormData();
  form.append("purpose", "RECEIPT");
  form.append("file", Bun.file(receipt, { type: "image/png" }), "receipt.png");
  const file = await asCustomer<{ id: number }>(phone, "POST", "/v1/files", form);
  await asCustomer(phone, "POST", "/v1/payments", {
    kind: "TRANSFER",
    bookingId: booking.id,
    fileId: file.id,
  });
}

/** The id of a resource by its name, such as "Court B". */
export async function resourceId(name: string) {
  const { content } = await asCustomer<{ content: { id: number; name: string }[] }>(
    OWNER_PHONE,
    "GET",
    "/v1/resources?size=100",
  );
  return content.find((r) => r.name === name)!.id;
}
