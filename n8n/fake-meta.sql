-- Pretend Meta, locally and on the demo server: every message the Assistant sent (n8n/workflows/fake-meta.json).
CREATE TABLE IF NOT EXISTS fake_meta_messages (
  id bigserial PRIMARY KEY,
  message_id text NOT NULL UNIQUE,
  phone_number_id text NOT NULL,
  to_wa_id text NOT NULL,
  body text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now()
);

-- Meta's `interactive` object (reply buttons or a list) when the message had choices.
ALTER TABLE fake_meta_messages ADD COLUMN IF NOT EXISTS interactive jsonb;

CREATE INDEX IF NOT EXISTS fake_meta_messages_chat ON fake_meta_messages (phone_number_id, to_wa_id, id);

-- T38: photos and files a customer "sent", as base64. Meta keeps media for 30 days; this keeps it until truncated.
CREATE TABLE IF NOT EXISTS fake_meta_media (
  id text PRIMARY KEY,
  mime_type text NOT NULL,
  data text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Read receipts and "typing…": which customer messages the Assistant marked read, and whether it was typing.
CREATE TABLE IF NOT EXISTS fake_meta_reads (
  phone_number_id text NOT NULL,
  message_id text NOT NULL,
  typing boolean NOT NULL,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (phone_number_id, message_id)
);
