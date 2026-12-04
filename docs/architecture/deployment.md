# Deployment

## v1 setup

Two servers, each running Docker Compose from [`compose.prod.yaml`](../../compose.prod.yaml), copied to the server as `/opt/turftap/compose.yaml`:

- **The dev and demo server** (now): a rented VPS (OVH, Ubuntu 26.04) at `turftap.online`, in `demo` mode for good, with test sign-in, demo data and the Assistant talking to pretend Meta. It's where every tag is tried and where venue owners see TurfTap.
- **The live server** (at go-live): a second server, set up the same way, in `live` mode with the real adapters. Test data and fake sign-in never sit next to real data, and the demo keeps running after go-live (see [Going live](#going-live)).

| Service | Notes |
|---|---|

| `web` | Caddy, the only thing open to the internet (ports 80/443). Its image also holds the built portal and console. HTTPS for `<domain>`, `console.<domain>`, `api.<domain>` and the wildcard `*.<domain>` for tenant portals. The wildcard certificate needs the DNS challenge, so the image is built with Caddy's Cloudflare plugin. On the portal and console addresses, `/v1` goes to the API, so the apps call it on their own address. |
| `api` | One image of the backend. Also runs the pg-boss jobs. Not published on any port. |
| `migrate` | The API image running `scripts/migrate.ts`. Started only by the release. |
| `postgres` | Two databases: `turftap` (app) and `n8n`. Named volume. |
| `n8n` | The Assistant, with pretend Meta in place of Meta ([assistant.md](assistant.md#on-the-demo-server)). In `demo` mode Caddy serves the chat emulator at `chat.<domain>` and passes only its three webhooks through to n8n. The editor is reached only by SSH tunnel. The release loads the Assistant's tables, credentials and workflows with `n8n/setup.sh`. The real WhatsApp connection replaces pretend Meta on the live server (T40). |
| `gemini-relay` | Passes the Assistant's Gemini calls on to Google, asking Gemini to think less ([ADR 0014](../adr/0014-gemini-relay.md)). Runs [`n8n/gemini-relay.ts`](../../n8n/gemini-relay.ts) with Bun; publishes no port. |

Both apps are served by the `(app)` block in [`infra/web/app.caddy`](../../infra/web/app.caddy), which the demo and live setups import. It sends these headers:

- **Content-Security-Policy:** scripts, fonts and API calls only from the app's own address. Images also from `data:`, `blob:` and the file storage (`S3_ENDPOINT`, passed to `web`), and receipt PDFs from the file storage. `frame-ancestors 'none'`: no other site may show the apps in a frame. Inline styles are allowed, because React Aria adds small style blocks of its own (faster taps, no background scrolling behind a dialog).
- **Strict-Transport-Security:** browsers use HTTPS only, for a year, on every subdomain too.
- **Referrer-Policy** `strict-origin-when-cross-origin`, and **X-Content-Type-Options** `nosniff`.

The browser journeys serve the built apps with the same file, so a header that breaks a screen fails `bun run e2e`.

Uploaded files are not on the server: they live in a Cloudflare R2 bucket ([ADR 0012](../adr/0012-files-in-cloudflare-r2.md)).

- Only `web` publishes ports to the internet. Docker's published ports skip the `ufw` firewall, so nothing else may publish one. The one exception is n8n's editor, published on `127.0.0.1:5678` only, which the internet can't reach: open it with `ssh -L 5678:localhost:5678 turftap` and http://localhost:5678.
- Every volume is **named**, never anonymous, so recreating a container can't silently start an empty database.
- `restart: unless-stopped` on every service, and logs are capped at 5 × 10 MB per service.
- The production project is named `turftap-prod`, so it can never take over the local `turftap` containers.
- `compose.yaml` in the repo is for local development: Postgres (`127.0.0.1:5433`, with `turftap`, `turftap_test` and `n8n` databases), SeaweedFS (`127.0.0.1:8334`), n8n (`127.0.0.1:5679`) and the Gemini relay, which n8n alone reaches. These ports avoid clashing with other projects on the default ones; each can be changed in `.env`.

### Hidden, demo and live

`SITE_MODE` in the server's `.env` picks one of three Caddy setups in [`infra/web/`](../../infra/web/):

- **`hidden`**: every address shows a "coming soon" page, and the API can't be reached from the internet. Releases still run in full, so the pipeline is tested on every tag. The API runs with `NODE_ENV=development` and the fake adapters, which is safe only because nobody outside can reach it.
- **`demo`** (now): the real portal and console with the demo tenant and test sign-in, plus the chat emulator at `chat.<domain>`, for showing TurfTap to venue owners on their own phones. Only people given the demo link get in: opening any address with `?demo=<DEMO_KEY>` sets a cookie for 30 days and drops the key from the address, keeping the rest of it. Without the cookie every address, `/v1` and the chat's webhooks included, shows "coming soon". `api.<domain>` stays closed. Anyone with the link can sign in as anyone, so the database must hold demo data only (see [Demo](#demo)).
- **`live`**: the real apps on the real addresses. Needs `NODE_ENV=production`, so every fake must be replaced first (see [Going live](#going-live)).

For the demo, `BASE_DOMAIN` is `turftap.online` (DNS on Cloudflare). `turftap.lk` is still the planned address for go-live. The portal reads the tenant from the first part of its address, so the same image works on any domain.

## Config and secrets

- All settings are environment variables, read into **one typed config object** and checked by Zod at startup.
- Every setting is listed in `.env.example`. Secrets have no default: a missing secret stops the app from starting.
- `.env` is never committed. Treat a secret that ever touched a repo or a chat as leaked and replace it.

## Auth0

Sign-in uses Auth0's passwordless SMS connection ([ADR 0008](../adr/0008-phone-login-for-everyone.md), [ADR 0010](../adr/0010-login-codes-fall-back-to-sms.md)). Set up once per Auth0 tenant:

1. **Authentication > Passwordless > SMS**: code length 6, expiry 180 seconds (`SIG-01`), and turn on **Use Tenant-level Messaging Provider**.
2. **Branding > Phone Provider > Custom**, delivery method Text: paste [`infra/auth0/custom-phone-provider.js`](../../infra/auth0/custom-phone-provider.js) and add the secrets `API_URL` (`https://api.turftap.lk`) and `HOOK_SECRET` (the API's `AUTH0_HOOK_SECRET`).
3. Relabel the resend link on the code screen to "Didn't get it? Send by SMS" (custom text for the passwordless SMS prompt).
4. Check how many wrong codes Auth0 accepts before asking for a new one. `SIG-01` asks for 3.

## Cloudflare R2

1. Create one bucket (for example `turftap-files`) with the Asia-Pacific location hint. Leave public access off.
2. Create an API token with **Object Read & Write** on that bucket only.
3. Set `STORAGE_PROVIDER=s3`, `S3_ENDPOINT=https://<account id>.r2.cloudflarestorage.com`, `S3_REGION=auto`, `S3_BUCKET` and the token's `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`.
4. To check the adapter against R2, make a second bucket named `turftap-test` with its own token, then run `TEST_S3_ENDPOINT=... TEST_S3_ACCESS_KEY_ID=... TEST_S3_SECRET_ACCESS_KEY=... bun test src/adapters/object-storage` in `apps/api`.

## Gemini receipt reader

1. Set `RECEIPT_READER=gemini`. It uses the same `GEMINI_API_KEY` as the Assistant, and the model in `RECEIPT_READER_MODEL` with low thinking: reading a receipt needs no long reasoning, and it keeps replies quick and cheap.
2. Before changing the model, check the new one reads the sample receipts: `TEST_GEMINI_API_KEY=... RECEIPT_READER_MODEL=<new model> bun test src/adapters/receipt-reader` in `apps/api`.

## WhatsApp

The API sends login codes and customer messages through Meta's WhatsApp Cloud API. All of TurfTap's numbers sit in one WhatsApp Business Account, reached with one access token.

1. In [Meta for Developers](https://developers.facebook.com/apps), create a **Business** app and add **WhatsApp**. Meta gives it a test number; a real number is added under **WhatsApp → API Setup**.
2. In Business Settings, add a **System User** (Admin), assign it the app and the WhatsApp Business Account with full control, and generate a token with `whatsapp_business_messaging` and `whatsapp_business_management`. Pick "never expires".
3. Set `MESSAGING_PROVIDER=whatsapp-cloud`, `WHATSAPP_ACCESS_TOKEN`, and from **API Setup** the TurfTap number's `WHATSAPP_PHONE_NUMBER_ID` and the `WHATSAPP_BUSINESS_ACCOUNT_ID` shown under it. That is not the business portfolio's id from Business Settings, which looks alike. `WHATSAPP_GRAPH_URL` has Meta's API version; change it when Meta retires that version.
4. Run `bun run whatsapp:templates`. It lists what Meta says blocks sending, sends Meta every template in `whatsapp-cloud-templates.ts` that the account doesn't have yet, and shows each one's status. Run it again until all are `APPROVED`; until then, those messages are refused.
5. Link each tenant's number with `bun run whatsapp:link` (its phone number id is under **API Setup**).
6. To check the adapter against Meta, run `TEST_WHATSAPP_ACCESS_TOKEN=... TEST_WHATSAPP_PHONE_NUMBER_ID=... TEST_WHATSAPP_TO=+94... bun test src/adapters/messaging-channel` in `apps/api`. It sends 2 real messages to `TEST_WHATSAPP_TO`. A test number only sends to phones added under **API Setup → To**.

**Before Meta sends anything to customers** it needs three things from the business, and step 4 lists the ones missing:

- A complete business profile: legal name, country and website, under Business Settings → **Business info**.
- **Business verification**, under Business Settings → **Security Center**. Meta checks the company's documents, which can take days. Until then it refuses to create `login_code` ("does not have permission to create message template").
- A payment method on the WhatsApp Business Account, under WhatsApp Manager → **Billing**.

**Template rules**: Meta refuses a template that starts or ends with a value, and decides its category itself. A rejected one shows its reason; change its wording in the file and run step 4 again to send the new wording. An approved one keeps Meta's copy: edit it in WhatsApp Manager to match the file, or give it a new name in `WHATSAPP_TEMPLATES`.

## Database changes

- Migrations are plain SQL files in `apps/api/migrations/`, generated by `drizzle-kit` (`bun run db:generate`) and then read by a person before committing. `bun run db:migrate` applies them ([ADR 0009](../adr/0009-drizzle-migrations.md)).
- Migrations change structure only. Demo data lives in seed scripts that are safe to run twice.
- Migrations run as **their own step** before the new version starts, never on app start-up.
- Removing or renaming a column takes two releases: first stop using it, then drop it.

## Platform Admin scripts

In v1 a Platform Admin creates tenants (`bun run tenant:create <slug> <name> <owner phone> "<owner name>"`), turns them off and on (`tenant:off`, `tenant:on <slug>`), lists them (`tenants:list`), makes a user a Platform Admin (`admin:add <phone>`) and links WhatsApp numbers (`whatsapp:link`, `whatsapp:unlink`) by running scripts on the server, against the production database and settings ([platform-admin.md](../spec/platform-admin.md)). The scripts go through the same services as the API, so the same rules apply. On the server they run inside the API image, as the `deploy` user (see [On the server](#releases)): `TURFTAP_VERSION=$(cat .version) docker compose run --rm migrate bun scripts/whatsapp-link.ts <arguments>` (the file is the command's name with `-` for `:`, such as `scripts/tenant-create.ts`). `tenant:create` prints a WhatsApp link with the new Owner's sign-in message, to send them.

## Releases

1. A pull request merges into `main` after CI passes (lint, type check, all tests).
2. Tag the commit on `main` and push the tag: `git tag v0.2.0 && git push origin v0.2.0`.
3. [`release.yml`](../../.github/workflows/release.yml) checks that the tag is on `main`, runs the full check, builds the `api` and `web` images and pushes them to GHCR as `ghcr.io/nasrullaunais/turftap-<api|web>:<tag>`.
4. It then copies the Assistant's files (`n8n/setup.sh`, the SQL files, the Gemini relay and the workflows) to `/opt/turftap/n8n`, connects to the server as the `deploy` user and runs [`infra/deploy/release.sh`](../../infra/deploy/release.sh): pull → start Postgres → back up (the last 10 backups stay in `/opt/turftap/backups`) → migrate → start the new version → wait up to 2 minutes for both services to be healthy (`/health/ready` for the API) → load the Assistant into n8n.
5. If the new version isn't healthy, the script starts the previous one again and the run fails, so GitHub emails you. The migration stays: migrations only add, and removals take two releases (see [Database changes](#database-changes)).

**Going back by hand:** in GitHub, open Actions → release → Run workflow, pick the older tag under "Use workflow from", and run it. It skips the build and releases that tag's images.

**On the server:** `ssh ubuntu@167.114.120.81`, then `sudo -iu deploy` and `cd /opt/turftap` (only `deploy` can open that folder). From there: `docker compose ps`, `docker compose logs -f api`, and `cat .version` for the running version.

### Server setup (once per server)

1. Log in as `ubuntu` with an SSH key, copy [`infra/deploy/setup-server.sh`](../../infra/deploy/setup-server.sh) over and run `sudo bash setup-server.sh "<deploy public key>" 167-114-120-81.sslip.io`. It installs Docker and automatic security updates, adds 2 GB of swap, opens only SSH/80/443, turns off password logins, creates the `deploy` user and writes `/opt/turftap/.env` with new secrets.
2. Copy `/opt/turftap/.env` into a password manager. It exists nowhere else.
3. In GitHub, the `production` environment (usable only by `v*` tags) holds the secrets `DEPLOY_SSH_KEY` (the deploy key's private half) and `DEPLOY_KNOWN_HOSTS` (the server's SSH host key line), and the variable `DEPLOY_HOST`.

### Demo

1. Point the domain's DNS at the server as in [Going live](#going-live) steps 2 and 3.
2. In `/opt/turftap/.env`: `SITE_MODE=demo`, `BASE_DOMAIN`, `CLOUDFLARE_API_TOKEN`, `DEMO_KEY=$(openssl rand -hex 32)`, and `CONSOLE_URL`/`CORS_ORIGINS` set to `https://console.<domain>`. The release refuses to start demo mode without a `DEMO_KEY`.
3. For the Assistant, also: `WHATSAPP_APP_SECRET=$(openssl rand -hex 32)` and `WHATSAPP_VERIFY_TOKEN=$(openssl rand -hex 32)`, made up here and never Meta's real ones, and `GEMINI_API_KEY`.
4. Run the release again for the current tag (Run workflow), then load the demo data: `TURFTAP_VERSION=$(cat .version) docker compose run --rm migrate bun scripts/seed.ts`, and give the demo tenant a made-up WhatsApp number: the same command with `bun scripts/whatsapp-link.ts demo 100000000000001 +94770000500`.
5. Share `https://demo.<domain>/?demo=<DEMO_KEY>` (portal), `https://console.<domain>/?demo=<DEMO_KEY>` (console) and `https://chat.<domain>/?demo=<DEMO_KEY>&business=100000000000001&phone=<customer phone>&name=Demo%20Sports` (the Assistant). Give each person their own customer phone: two people on the same one share a chat. To shut everyone out, change `DEMO_KEY` and recreate `web`.

### Going live

Go-live is on a second server, starting from an empty database; the dev and demo server keeps running as it is.

1. Rent the server and follow [Server setup](#server-setup-once-per-server) on it.
2. Buy the domain and move its DNS to Cloudflare. Add `A` records for the domain and `*` pointing at the new server, unproxied (grey cloud).
3. Make a Cloudflare API token with **Zone > DNS > Edit** on that zone.
4. In the new server's `/opt/turftap/.env`: `BASE_DOMAIN`, `CLOUDFLARE_API_TOKEN`, `CONSOLE_URL`, `CORS_ORIGINS`, the real adapters (Auth0, R2, WhatsApp, SMS, receipt reader), `NODE_ENV=production` and `SITE_MODE=live`.
5. Make the release workflow deploy to both servers, with the live one in its own GitHub environment. The live server's n8n needs the real WhatsApp connection in place of pretend Meta first (T40).
6. Run the release for the current tag. Check `https://api.<domain>/health/ready`, the console, and one tenant's portal.

## Backups

- Nightly `pg_dump` of both databases, sent to off-site storage (an R2 bucket of its own works).
- Files are already off-site in R2, but R2 is not a backup: a file deleted by mistake can't be brought back. Decide how to back up receipts before they go live.
- A restore is tested once a month. An untested backup doesn't count.

## Watching it

- JSON logs with a `requestId` on every line. The same id is returned as `traceId` in errors, so a user's screenshot leads straight to the log.
- `/health` (the process is up) and `/health/ready` (the database is reachable).
