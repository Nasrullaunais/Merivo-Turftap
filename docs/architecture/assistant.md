# The WhatsApp Assistant

The Assistant is an n8n workflow ([ADR 0006](../adr/0006-n8n-receives-chats.md)). It follows the GenexoAI WhatsApp bot design: a channel-neutral core, read-only AI tools, and fixed steps for anything that changes data. Stories: `AST-*`.

## Flow

```mermaid
flowchart TD
  wa[Meta webhook: message to a tenant's number] --> norm[Normalise: phone in +94 format, text, photo or PDF]
  norm --> once{First delivery<br/>of this message?}
  once -- no --> drop[No reply]
  once -- yes --> turn[Wait 2 s for more typed messages,<br/>and for this chat's answer in progress]
  turn --> tenant[GET /v1/whatsapp-numbers?phoneNumberId= → tenant]
  tenant --> off{Tenant on?}
  off -- no --> stop[No reply]
  off -- yes --> typing[Mark read, show typing…]
  typing --> cust[GET /v1/customers?phone= → known or new]
  cust --> photo{Photo or PDF?}
  photo -- yes --> waiting{How many bookings or<br/>memberships await payment?}
  waiting -- one --> pick[Save a receipt Chat Offer:<br/>is it for this one?]
  waiting -- several --> pick2[Save a receipt Chat Offer:<br/>which one is it for?]
  waiting -- none --> agent
  photo -- no --> offer{Does this message say yes to,<br/>or pick from, the waiting Chat Offer?}
  offer -- "yes, or a pick" --> write[Fixed step: book, cancel, or fetch the<br/>receipt from Meta and send it via the API]
  offer -- no, or no offer --> agent
  write --> agent[AI agent, Gemini<br/>memory keyed by tenant + phone]
  pick --> agent
  pick2 --> agent
  agent -- read tools --> tools[find free times,<br/>my bookings, my memberships]
  agent -- offer tools --> save[Check, price and save a Chat Offer]
  agent --> reply[Reply on WhatsApp, with the<br/>waiting Chat Offer's choices]
```

## Rules

- **The AI only reads (D-47).** Its tools call `GET` routes; the two offer tools also save a Chat Offer in n8n's database. Booking and cancelling happen in a fixed n8n step, only when a later message says yes to that exact Chat Offer (see [Booking and cancelling](#booking-and-cancelling)). Receipts are sent by a fixed step too (see [Receipts](#receipts)).
- **Every API call** sends the assistant key plus `X-Tenant-Id` and `X-Customer-Phone` ([tenancy.md](tenancy.md)). The API applies the same rules as the portal. The Assistant gets no extra powers.
- **Chat memory** uses n8n's Postgres chat memory in the **n8n database**, keyed by `tenantId:phone`, in `n8n_chat_histories` from [`n8n/schema.sql`](../../n8n/schema.sql). n8n's own table has no time, so ours adds `created_at`; before each answer, **Forget Old Chats** deletes every chat whose newest message is over 30 minutes old, so 30 minutes of silence starts a fresh chat. n8n never connects to the app database.
- **Whole turns in memory.** The memory keeps each answer's tool calls and tool answers too, and reads only the last 30 messages (twice its `contextWindowLength` of 15). Cut in the middle of an answer, the history starts with a tool call, which Gemini refuses, so every later message would get the sorry reply. **Forget Old Chats** therefore also deletes the chat's oldest whole turns, keeping at most 30 messages that start with a customer message.
- **Each message once, one answer at a time.** **Note Message** keeps every message's Meta id in `assistant_inbox`; Meta may deliver a message again, and a second delivery stops there. People often type a few short messages in a row ("hi", "futsal", "tomorrow 7?"): a typed message, or a tap on a plain choice, waits 2 seconds (**Wait For More**), and only the newest of a run of them goes on, with all their words, one per line. A tap on an offer button and a photo or file go on alone, at once. **Take Turn** also holds a message while the same chat's previous answer is still being worked on (**Wait For Earlier Answer**, up to 90 seconds), so the answer to a quick follow-up sees the one before it. **End Turn** marks the messages answered after the reply is sent.
- **Blue ticks and "typing…" at once.** Once the tenant is known to be on, **Show Typing** tells Meta the newest message was read and shows "typing…" ([Meta's typing indicator](https://developers.facebook.com/docs/whatsapp/cloud-api/typing-indicators)), so the customer knows an answer is coming while Gemini works. Meta drops it when the reply is sent, or after 25 seconds. A turned-off tenant never shows it, since no answer follows, and a failure of this step never stops the answer.
- **AI model:** Gemini (the newest stable Flash), through the `Gemini` credential. The model name lives only in the workflow, so changing it is an n8n change only. Calls go through the **Gemini relay** ([`n8n/gemini-relay.ts`](../../n8n/gemini-relay.ts)), which asks Gemini to think less, since n8n's Gemini step can't: it halves the typical reply time ([ADR 0014](../adr/0014-gemini-relay.md)). If the relay is down, every customer gets the sorry reply.
- **Language (D-45):** the agent replies the way the customer wrote: English, Sinhala or Tamil, and in English letters when they typed Sinhala or Tamil in English letters.
- **Only TurfTap data.** The prompt says to answer only from what it was given and from tool answers; when unsure, it says so and gives the venue's phone.
- **Unknown or stuck:** the reply includes the venue's phone number (`AST-06`). One active venue: its name and phone in one sentence. Several: a list of each with its phone.
- **Only Meta gets in.** Every delivery must carry Meta's `X-Hub-Signature-256`, an HMAC of the body made with the app secret. Anything else gets 401 and is dropped, so nobody can pretend to be a customer. The `GET` on the same address answers Meta's one-time verify check.
- **Answer Meta first.** The workflow replies 200 as soon as the signature checks out, then does the work and sends the answer as a separate request to Meta. Meta resends a message it thinks went unanswered, so a slow answer must never hold up the 200.
- **New number (`AST-05`, D-44):** for a phone with no customer record at the tenant, the agent answers the question and, in the same reply, asks the name in the customer's language. When a later message gives it, the agent returns it as `customerName` and a fixed step saves it with `POST /v1/customers`. A name from a known customer is ignored.
- **No reply** when the business number is unknown or its tenant is off, and for Meta's delivery and read receipts.

## What the agent works with

- **Its instructions**, written fresh for each message by **Gather**: the tenant's name; each active venue with its address, phone, opening hours, how paying and cancelling work, its resources (sport, slot length, Start Interval, default price, Price Rules) and Membership Plans; today's date and time in Sri Lanka with the next 7 dates and the last bookable date (D-06); and whether the customer is known, with their name. The prompt itself is [`n8n/prompts/assistant.md`](../../n8n/prompts/assistant.md).
- **Read-only tools**, each a call of the **TurfTap Assistant Tools** workflow ([`assistant-tools.json`](../../n8n/workflows/assistant-tools.json)). The tenant and phone are filled in by the workflow, never by the AI. Answers are turned into Sri Lankan times ("7:00 pm") and "LKR 2,500" before the agent sees them.

| Tool | API call |
|---|---|
| `find_free_times` | `GET /v1/availability?date=&free=true` for each date the AI gives, up to 7 in one call, with `venueId`, `type`, `from`, `to` when the AI gives them. A question about several days takes one tool call, not one per day |
| `my_bookings` | `GET /v1/bookings?from=<now>`: the customer's upcoming bookings, each with its `bookingId` |
| `my_memberships` | `GET /v1/memberships`: the customer's memberships, newest first |
| `offer_booking` | `GET /v1/availability` for that one start time (free? exact price?) and `GET /v1/bookings?status=AWAITING_PAYMENT` (D-07), then saves a `book` Chat Offer. A new customer's name is required |
| `offer_cancel` | `GET /v1/bookings/:id` (theirs? still cancellable?), then saves a `cancel` Chat Offer |

- **Its answer** is one JSON object, read by **Read Answer**. Text around the object is ignored. An answer with no object, or no `reply`, is never sent, since it may be the AI's own notes: the customer gets the fixed sorry message with the venue's phone, or, if something was just booked or sent, its details, as **Sorry** sends them:

```json
{ "reply": "Text to send", "choices": ["7:00 pm", "8:00 pm"], "listButton": "", "customerName": null, "confirmOffer": false }
```

`confirmOffer` is true when the reply asks again about a Chat Offer that was already waiting; a new offer needs no flag. In both cases Read Answer gives the two choices the offer's ids (`offer-yes-<id>`, `offer-no-<id>`) and adds the offer's short summary as the message footer.

`choices` (in the customer's language) go out as up to 3 WhatsApp reply buttons (title up to 20 characters) or as a list of 4 to 10 rows (title up to 24 characters, opened by a button labelled `listButton`). Labels that are too long are shortened. No choices, or a reply over 1,024 characters, goes out as plain text. A tapped button or row comes back from Meta as `interactive.button_reply` or `list_reply`, and its title is read as what the customer typed.

- **Failures:** if Gemini fails, or saving the name fails, the customer gets the fixed "Sorry, something went wrong" reply with the venue's phone. If a booking was made just before, that reply still carries its payment details. A tool that fails tells the agent, which says it can't check right now.

## Booking and cancelling

Stories `AST-02`, `AST-04`; decisions D-47, D-48. The agent never books or cancels. It makes a **Chat Offer**, the customer says yes in a later message, and a fixed step does it.

**The offer.** A Chat Offer is one booking of one resource, and D-07 lets one booking wait for payment at a time, so a customer wanting two courts at once gets the first offered and is told the next can be booked once its receipt is sent, or to call the venue. `offer_booking` or `offer_cancel` checks what it can first (free, price, D-07, cancellable) and, if all is well, saves one row in `assistant_chat_offers` ([`n8n/schema.sql`](../../n8n/schema.sql)):

| Column | What |
|---|---|
| `id` | A new number for every offer, so the buttons of a replaced offer no longer match |
| `session_id` | `tenantId:phone`, unique: one offer per chat, and a new one replaces the old |
| `kind` | `book`, `cancel`, or `receipt` ([Receipts](#receipts)) |
| `details` | What the fixed step sends to the API (`resourceId`, `startsAt`, `slots`, `price`, or `bookingId`), the summary the agent repeats, the footer, and a new customer's name. A `receipt` offer holds the photo's Meta media id and the `options` it may pay for |
| `created_at` | An offer runs out after 10 minutes |

**The yes.** Before the agent runs, **Find Offer** loads the chat's offer and **Decide** reads the message:

- A tap on `offer-yes-<id>` or `offer-no-<id>` is exact. An older offer's button is "stale" and does nothing.
- Typed words go to **Offer Check**, a second small Gemini call that sees only the offer's summary and the message and answers `YES`, `NO` or `OTHER`. Anything with a question or a change ("yes, but at 7?") is `OTHER`, and the offer keeps waiting.
- Text that claims to come from TurfTap or a system is just the customer's words. At worst it can accept the customer's own offer, which they could tap anyway.

**Doing it.** On yes, **Take Offer** deletes the row and returns it in one statement, so a double tap books once. **Book** sends `POST /v1/bookings` with the price that was shown; if it has changed, the API refuses with `tt_bkg_012` and books nothing (D-48). **Cancel Booking** sends `PATCH /v1/bookings/:id` with `status: CANCELLED`; the API applies the cut-off.

**Telling the customer.** **Word Outcome** tells the agent what happened, in the prompt's "Chat Offer" section, and the agent words it in the customer's language:

| What happened | The agent is told to |
|---|---|
| Booked, waiting for payment | Say it's held, not confirmed until paid; how to send the receipt |
| Booked at a Pay at Venue venue | Say it's confirmed, pay at the venue |
| Just taken (`tt_bkg_002`) | Say sorry and offer the nearest free times |
| Price changed (`tt_bkg_012`) | Give the new price and make a new offer |
| Already one waiting for payment (`tt_bkg_003`) | Pay for it or cancel it first |
| Cancelled | Say so; if they had paid, give the venue's phone for the refund |
| Not cancelled (after the cut-off) | Pass on the API's message with the venue's phone |
| Said no, ran out, or already used | Nothing changed; ask what they'd like |

After a booking, code adds the exact details below the agent's reply in English: the booking, the amount due, the pay-by time and the venue's bank account. The agent doesn't repeat them, so no AI can get a digit wrong.

## Receipts

Story `AST-03`. A customer pays by bank transfer and sends the Transfer Receipt in the chat, as a photo, or as a JPG, PNG or PDF file (WhatsApp's `image` or `document` message). Any other file is not a receipt; the agent says it can't open it.

**What it pays for.** **Decide** reads every photo or PDF as a receipt. **Find Waiting Bookings** and **Find Waiting Memberships** list the customer's `AWAITING_PAYMENT` ones (`GET /v1/bookings` and `GET /v1/memberships`, `status=AWAITING_PAYMENT`); one past its Payment Time Limit no longer counts.

| Waiting | What happens |
|---|---|
| None | Nothing is sent. The agent checks the customer's bookings and memberships and says why, for example that the venue is already checking their receipt |
| None, while a booking Chat Offer waits for their yes | Nothing is sent. The agent asks them to say yes to the booking first, with its Yes and No again, and then to send the receipt |
| One | **Save Receipt Offer** saves a `receipt` Chat Offer with the photo's Meta media id and the one thing waiting. The agent asks if the photo is the receipt for it, with Yes and No (`offer-yes-<id>`, `offer-no-<id>`), read like a booking's (D-49). Yes sends it, through **Take Offer** as for bookings |
| Several | The same Chat Offer, with each thing waiting. The agent asks which one; the reply's choices are those things, with ids `offer-pick-<offer id>-<n>`. A tap is exact; typed words ("the gym one", "2") go to **Offer Check**, which answers with the number, `NO` or `OTHER`. A pick sends it |

**Sending it.** **Media Info** asks Meta where the media is (`GET <graph>/<media id>`), and **Download Media** fetches it with the same access token. A file over 5 MB isn't downloaded. **Upload Receipt** sends it to `POST /v1/files` (`purpose: RECEIPT`), and **Send Receipt** to `POST /v1/payments` (`kind: TRANSFER`). The API does every check, as for the portal: the file's type, the Payment Time Limit, and that it still waits for payment. Nothing is downloaded before the customer confirms. Two photos sent at once save one Chat Offer each; the newer replaces the older, so only one can be sent.

**Telling the customer.** **Word Outcome** tells the agent what happened, and the agent words it. On success, code adds what the receipt was sent for, and the amount, below the reply. If the agent then fails, **Sorry** still sends those lines.

| What happened | The agent is told to |
|---|---|
| Sent | Say the venue checks it next, that it won't expire meanwhile, and that a message comes once it's accepted |
| Too late (`tt_pay_009`) | Say it expired; for a booking, offer free times again |
| No longer waiting (`tt_pay_010`) | Check their bookings or memberships and say where it stands |
| File refused, or over 5 MB | Ask for a screenshot, or a JPG, PNG or PDF of at most 5 MB |
| Meta or the API failed | Say sorry, ask them to send it again soon, and give the venue's phone |

## Messages the backend sends

Confirmations, rejections, cancellations, reminders and login codes are sent by the API through `MessagingChannel`, not by n8n. Login codes come from the shared TurfTap number. New staff and a new tenant's Owner get no message from TurfTap: Meta counts those as marketing, so the Owner or Platform Admin sends the sign-in link from their own WhatsApp (D-51). Messages about a booking or membership come from the tenant's number.

Messages to a customer go through `notifyCustomer()` in the `notifications` module, called inside the transaction that saves the change. It queues a job, so nothing is sent if that change rolls back. When the job runs it sends a template from the tenant's number to the customer's current phone. A tenant that is off sends nothing. A tenant with no number linked sends nothing and a warning is logged with its tenant id (D-04).

WhatsApp only allows free-form messages within 24 hours of the customer's last message. Outside that window, Meta requires **pre-approved message templates**. Every backend-sent message therefore has a template, approved by Meta for TurfTap's WhatsApp Business Account, in English only for now. Their names are in `WHATSAPP_TEMPLATES` in `apps/api/src/ports/messaging-channel.ts`, and their wording in `apps/api/src/adapters/messaging-channel/whatsapp-cloud/whatsapp-cloud-templates.ts`. Login codes use Meta's own authentication template, `login_code`, with a button that copies the code. A new template is added to both files, then sent to Meta with `bun run whatsapp:templates` ([deployment](deployment.md#whatsapp)).

## Where the workflow lives

The workflow is exported as JSON to `n8n/workflows/assistant.json` and committed, with its tools workflow (`assistant-tools.json`) and its manual test checklist beside it (`assistant.checklist.md`, D-17). Changes made in the n8n editor are exported with `bun run assistant:export` and committed in the same pull request as any API change they need. Credentials are never exported.

The prompt is in the agent node and in `n8n/prompts/assistant.md`, where it's easy to read and review. `bun run assistant:export` writes the file from the workflow, and `bun run check` fails when the two differ.

## Settings

Secrets live in n8n, never in the export. HTTP steps use n8n **credentials**; Code steps can't read credentials, so the two values they check come from the n8n container's environment (`N8N_BLOCK_ENV_ACCESS_IN_NODE=false`).

| Name | Kind | What |
|---|---|---|
| `TurfTap API (Assistant key)` | Header credential | `Authorization: Assistant <ASSISTANT_API_KEY>` |
| `WhatsApp Cloud API` | Header credential | `Authorization: Bearer <Meta access token>` |
| `Gemini` | Google Gemini credential | `GEMINI_API_KEY`, the AI model's key; its host is the Gemini relay, `http://gemini-relay:8790` |
| `n8n database` | Postgres credential | n8n's own database, for chat memory and the other tables in [`n8n/schema.sql`](../../n8n/schema.sql) |
| `TURFTAP_API_URL` | Environment | Where the API is |
| `WHATSAPP_GRAPH_URL` | Environment | Meta's Graph API with its version, like `https://graph.facebook.com/v23.0` |
| `WHATSAPP_APP_SECRET` | Environment | Checks Meta's signature |
| `WHATSAPP_VERIFY_TOKEN` | Environment | Answers Meta's verify check |

The Code steps also need `NODE_FUNCTION_ALLOW_BUILTIN=crypto` for the signature check.

## Running it locally

There's no Meta locally, so another workflow, **pretend Meta** ([`n8n/workflows/fake-meta.json`](../../n8n/workflows/fake-meta.json)), stands in for Meta's Graph API: `WHATSAPP_GRAPH_URL` points at it, it keeps every message the Assistant sends in `fake_meta_messages` (text, reply buttons and lists) and hands them back from `POST /webhook/fake-meta/inbox`. It also keeps the Assistant's read receipts, with or without "typing…", in `fake_meta_reads`; the inbox returns them for the customer message ids given in `sentIds`. For receipts it also keeps the photos and files a customer "sent" in `fake_meta_media`: `POST /webhook/fake-meta/media` with `{ mimeType, data }` (base64) stores one and answers its id, and the Assistant fetches it like Meta's media, with the access token. The Assistant itself runs exactly as it will live; only that address changes.

```bash
bun run assistant:setup   # n8n tables, credentials made from .env, the workflows; run again after pulling changes
bun run emulator          # WhatsApp-style chat on http://localhost:5175
```

The **chat emulator** ([`tools/chat-emulator`](../../tools/chat-emulator), adapted from GenexoAI's) sends each message the way Meta does, signed with the app secret from `.env`, to the business number picked in its settings (tap the business's name, as for contact info in WhatsApp), and shows the answers from pretend Meta's inbox, with their reply buttons and lists. Tapping one sends the tap the way Meta does. A message's ticks turn blue, and "typing…" shows, only when the Assistant says so through pretend Meta, as on a phone. The paperclip sends a file and the camera a photo, with the typed text as the caption. It copies WhatsApp's look, light or dark like the computer. It's a testing tool, so the portal and console rules don't apply to it. Opened with `?business=<Meta id>&phone=<customer phone>&name=<business>`, as `bun run demo` does, it starts with those settings and looks like the customer's chat with that business.

n8n runs in Docker and reaches the API on your computer at `host.docker.internal`. If your computer runs the `ufw` firewall, let Docker's networks through to the API once: `sudo ufw allow in from 172.16.0.0/12 to any port 3000 proto tcp`.

## On the demo server

The dev and demo server runs the Assistant the same way, with pretend Meta, so venue owners can try it on their phones ([deployment.md](deployment.md#demo)):

- n8n runs from `compose.prod.yaml` with the same settings as locally, except `TURFTAP_API_URL` is `http://api:3000`. Its app secret and verify token are made up for that server, never Meta's real ones.
- Each release runs `n8n/setup.sh`, the same script as `bun run assistant:setup`, after the API is up.
- Caddy serves the built emulator at `chat.<domain>`, behind the demo key like the other addresses. Only `/webhook/whatsapp`, `/webhook/fake-meta/inbox` and `/webhook/fake-meta/media` go through to n8n.
- The emulator reads the app secret from `/emulator-settings.json` when it starts: Vite serves it from `.env` locally, and Caddy from the server's `.env`. Anyone with the demo link can sign messages, which only reach pretend Meta's chats.
