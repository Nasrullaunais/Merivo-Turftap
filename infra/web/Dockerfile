# Built from the repo root: docker build -f infra/web/Dockerfile .
FROM oven/bun:1.4.5-alpine AS frontends
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile --filter '@turftap/portal' --filter '@turftap/console' --filter '@turftap/chat-emulator'
RUN cd apps/portal && bunx vite build && cd ../console && bunx vite build && cd ../../tools/chat-emulator && bunx vite build

FROM caddy:2.11.9-builder-alpine AS caddy
RUN xcaddy build --with github.com/caddy-dns/cloudflare

FROM caddy:2.11.9-alpine
COPY --from=caddy /usr/bin/caddy /usr/bin/caddy
COPY infra/web/*.Caddyfile infra/web/app.caddy /etc/caddy/
COPY infra/web/coming-soon /srv/coming-soon
COPY --from=frontends /app/apps/portal/dist /srv/portal
COPY --from=frontends /app/apps/console/dist /srv/console
COPY --from=frontends /app/tools/chat-emulator/dist /srv/chat
RUN for mode in hidden demo live; do \
      BASE_DOMAIN=example.com CLOUDFLARE_API_TOKEN=validate-only-not-a-real-token-000000000 DEMO_KEY=validate-only \
      caddy validate --adapter caddyfile --config /etc/caddy/$mode.Caddyfile || exit 1; \
    done
