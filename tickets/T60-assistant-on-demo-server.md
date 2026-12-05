# T60 The Assistant on the demo server

Status: doing · Stories: `AST-01` to `AST-06` (shown, not changed) · Depends on: T38, T43 · Decision: **D-95**

## Goal
Venue owners given the demo link chat with the real Assistant on their phones, at `chat.<domain>`, with pretend Meta in place of Meta.

## Read first
- `docs/architecture/deployment.md` (Demo, Releases), `docs/architecture/assistant.md` (Settings, Running it locally), `compose.prod.yaml`, `infra/web/demo.Caddyfile`, `infra/deploy/release.sh`.

## Build
- `n8n` in `compose.prod.yaml`, the same n8n version as locally, its editor on `127.0.0.1` only.
- One setup script, `n8n/setup.sh`, used by `bun run assistant:setup` and by every release.
- The web image carries the built chat emulator. In `demo` mode Caddy serves it at `chat.<domain>` behind the demo key and passes only its three webhooks to n8n.
- The emulator reads the app secret when it starts instead of at build time, because CI builds the image without the server's secret.
- The demo link keeps the rest of its address, so one link opens the chat with its settings.
- `chat` joins the addresses a tenant can't take.

## Done when
- `bun run check` passes.
- Locally, through the built web image: no demo key, no secret and no webhooks; with it, the emulator chats with the Assistant.
- After the release, the user chats with the Assistant at `chat.turftap.online` from the demo link.
