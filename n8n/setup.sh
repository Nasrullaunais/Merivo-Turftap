#!/usr/bin/env bash
# Loads the Assistant into n8n: its tables, credentials made from .env, its workflows and pretend Meta.
# Run from anywhere: locally with `bun run assistant:setup`, on the demo server by release.sh.
set -euo pipefail
cd "$(dirname "$0")/.."

WORKFLOW_IDS=(turftapAssistant turftapAstTools1 turftapFakeMeta1)
PRETEND_META_TOKEN=pretend-meta-token

setting() {
  local value
  value="$(grep -E "^$1=" .env | tail -n 1 | cut -d= -f2-)" || true
  if [[ -z "$value" ]]; then
    echo "Set $1 in .env (see .env.example)" >&2
    exit 1
  fi
  if [[ "$value" == *[\"\\]* ]]; then
    echo "$1 in .env may not contain \" or \\" >&2
    exit 1
  fi
  printf '%s' "$value"
}

# n8n prints its errors on stdout, so a step's output is shown only when it fails.
quiet() {
  local output
  if ! output="$("$@" 2>&1)"; then
    printf '%s\n' "$output" >&2
    return 1
  fi
}

assistant_api_key="$(setting ASSISTANT_API_KEY)"
gemini_api_key="$(setting GEMINI_API_KEY)"
postgres_password="$(setting POSTGRES_PASSWORD)"

echo "Creating the Assistant's tables in n8n's database"
for file in schema.sql fake-meta.sql; do
  docker compose exec -T -e PGOPTIONS=--client-min-messages=warning postgres \
    psql -q -U turftap -d n8n -v ON_ERROR_STOP=1 < "n8n/$file"
done

echo "Adding credentials"
quiet docker compose exec -T n8n n8n import:credentials --input=/dev/stdin <<JSON
[
  {
    "id": "turftapApiKey001",
    "name": "TurfTap API (Assistant key)",
    "type": "httpHeaderAuth",
    "data": { "name": "Authorization", "value": "Assistant $assistant_api_key" }
  },
  {
    "id": "whatsappCloudApi",
    "name": "WhatsApp Cloud API",
    "type": "httpHeaderAuth",
    "data": { "name": "Authorization", "value": "Bearer $PRETEND_META_TOKEN" }
  },
  {
    "id": "geminiApiKey0001",
    "name": "Gemini",
    "type": "googlePalmApi",
    "data": { "host": "https://generativelanguage.googleapis.com", "apiKey": "$gemini_api_key" }
  },
  {
    "id": "n8nOwnDatabase01",
    "name": "n8n database",
    "type": "postgres",
    "data": {
      "host": "postgres",
      "port": 5432,
      "database": "n8n",
      "user": "turftap",
      "password": "$postgres_password",
      "ssl": "disable"
    }
  }
]
JSON

echo "Loading workflows"
quiet docker compose exec -T n8n n8n import:workflow --separate --input=/turftap/workflows
for id in "${WORKFLOW_IDS[@]}"; do
  quiet docker compose exec -T n8n n8n publish:workflow "--id=$id"
done

echo "Restarting n8n so the workflows start listening"
quiet docker compose restart n8n
quiet docker compose up -d --wait n8n
echo "Done"
