-- Tables the Assistant keeps in n8n's own database; n8n never touches the app database (ADR 0006).
-- Applied by n8n/setup.sh: `bun run assistant:setup` locally, and every release on the demo server.

-- T35's name step, replaced by the agent asking in its reply (D-44).
DROP TABLE IF EXISTS assistant_name_asks;

-- The agent's chat memory, keyed "<tenantId>:<phone>". n8n's Postgres chat memory writes
-- session_id and message; created_at lets the workflow forget a chat after 30 minutes of silence.
CREATE TABLE IF NOT EXISTS n8n_chat_histories (
  id serial PRIMARY KEY,
  session_id varchar(255) NOT NULL,
  message jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS n8n_chat_histories_session ON n8n_chat_histories (session_id, created_at);

-- T37 (D-47): the one Chat Offer per chat waiting for the customer's yes. `details` holds what the
-- fixed step sends to the API and the summary shown; `message_id` is the message it was made in.
CREATE TABLE IF NOT EXISTS assistant_chat_offers (
  id serial PRIMARY KEY,
  session_id varchar(255) NOT NULL UNIQUE,
  kind text NOT NULL,
  details jsonb NOT NULL,
  message_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Every customer message once, by Meta's id, as Meta may deliver one again. Typed messages sent in a row
-- (`batched`) are answered together, and each chat gets one answer at a time (`taken_at` to `done_at`).
CREATE TABLE IF NOT EXISTS assistant_inbox (
  id serial PRIMARY KEY,
  chat text NOT NULL,
  message_id text NOT NULL UNIQUE,
  text text NOT NULL,
  batched boolean NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  taken_at timestamptz,
  done_at timestamptz
);

CREATE INDEX IF NOT EXISTS assistant_inbox_chat ON assistant_inbox (chat, id);
