import type { Choice, Choices, Inbox, Interactive, Settings } from "./types";

// Locally these go through the Vite proxy to n8n (vite.config.ts); on the demo server through Caddy.
const ASSISTANT_WEBHOOK = "/webhook/whatsapp";
const INBOX_WEBHOOK = "/webhook/fake-meta/inbox";
const MEDIA_WEBHOOK = "/webhook/fake-meta/media";
const SETTINGS_FILE = "/emulator-settings.json";

/** Meta's customer id: the phone's digits without "+". */
export const waIdOf = (phone: string) => phone.replace(/\D/g, "");

const utf8 = (text: string) => new TextEncoder().encode(text);

let appSecret: Promise<string> | undefined;

/** The app secret n8n checks signatures with, fetched once; a failed fetch is tried again next time. */
function loadAppSecret() {
  appSecret ??= fetch(SETTINGS_FILE).then(async (res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${SETTINGS_FILE}`);
    return ((await res.json()) as { appSecret: string }).appSecret;
  });
  appSecret.catch(() => (appSecret = undefined));
  return appSecret;
}

/** The X-Hub-Signature-256 Meta puts on every delivery. */
async function sign(body: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    utf8(await loadAppSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, utf8(body)));
  return "sha256=" + Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Meta's description of a photo or file a customer sent; the bytes are fetched by `id`. */
interface Media {
  id: string;
  mime_type: string;
  caption?: string;
  filename?: string;
}

/** What the customer sent: typed text, a photo or file, or a tap on one of the Assistant's choices. */
type Content =
  | { type: "text"; text: { body: string } }
  | { type: "image"; image: Media }
  | { type: "document"; document: Media }
  | {
      type: "interactive";
      context: { id: string };
      interactive:
        { type: "button_reply"; button_reply: Choice } | { type: "list_reply"; list_reply: Choice };
    };

/** The same body Meta's webhook sends when a customer writes to a business number. */
function metaDelivery({ businessNumberId, phone }: Settings, messageId: string, content: Content) {
  const waId = waIdOf(phone);
  return {
    object: "whatsapp_business_account",
    entry: [
      {
        id: "chat-emulator",
        changes: [
          {
            field: "messages",
            value: {
              messaging_product: "whatsapp",
              metadata: { display_phone_number: "", phone_number_id: businessNumberId },
              contacts: [{ profile: { name: "Chat emulator" }, wa_id: waId }],
              messages: [
                {
                  from: waId,
                  id: messageId,
                  timestamp: String(Math.floor(Date.now() / 1000)),
                  ...content,
                },
              ],
            },
          },
        ],
      },
    ],
  };
}

/** `messageId` is the customer's message id, which the Assistant's read receipt names. */
async function deliver(settings: Settings, content: Content) {
  const messageId = `wamid.emulator-${crypto.randomUUID()}`;
  const body = JSON.stringify(metaDelivery(settings, messageId, content));
  const res = await fetch(ASSISTANT_WEBHOOK, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Hub-Signature-256": await sign(body) },
    body,
  });
  return { ok: res.ok, status: res.status, messageId };
}

export const sendMessage = (settings: Settings, text: string) =>
  deliver(settings, { type: "text", text: { body: text } });

export const sendTap = (settings: Settings, choices: Choices, choice: Choice) =>
  deliver(settings, {
    type: "interactive",
    context: { id: choices.messageId },
    interactive:
      choices.kind === "button"
        ? { type: "button_reply", button_reply: choice }
        : { type: "list_reply", list_reply: choice },
  });

const base64Of = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

/**
 * Like WhatsApp: the file goes to pretend Meta first, then the message carries only its id.
 * Photos go as `image`, anything else, a PDF say, as `document`.
 */
export async function sendMedia(settings: Settings, file: File, caption: string) {
  const res = await fetch(MEDIA_WEBHOOK, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mimeType: file.type || "application/octet-stream",
      data: await base64Of(file),
    }),
  });
  if (!res.ok) return { ok: false, status: res.status, messageId: undefined };
  const { id } = (await res.json()) as { id: string };
  const media: Media = { id, mime_type: file.type, ...(caption ? { caption } : {}) };
  return deliver(
    settings,
    file.type.startsWith("image/")
      ? { type: "image", image: media }
      : { type: "document", document: { ...media, filename: file.name } },
  );
}

/** The buttons or list rows of an Assistant message, if it had any. */
export function choicesOf(messageId: string, interactive: Interactive | null): Choices | undefined {
  if (interactive?.type === "button") {
    const options = (interactive.action.buttons ?? []).map((button) => button.reply);
    return { kind: "button", messageId, options };
  }
  if (interactive?.type === "list") {
    const options = (interactive.action.sections ?? []).flatMap((section) => section.rows);
    return { kind: "list", messageId, listButton: interactive.action.button, options };
  }
  return undefined;
}

/** The Assistant's messages after `afterId`, and its read receipts for the customer's `sentIds`. */
export async function fetchInbox(
  settings: Settings,
  afterId: number,
  sentIds: string[],
): Promise<Inbox> {
  const res = await fetch(INBOX_WEBHOOK, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      phoneNumberId: settings.businessNumberId,
      to: waIdOf(settings.phone),
      afterId,
      sentIds,
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { messages, reads } = (await res.json()) as Partial<Inbox>;
  return {
    messages: Array.isArray(messages) ? messages : [],
    reads: Array.isArray(reads) ? reads : [],
  };
}
