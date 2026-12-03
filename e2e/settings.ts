// Ports beside the dev servers (3000, 5173, 5174), so `bun run dev` can keep running.
export const API_PORT = 3100;
export const PORTAL_PORT = 5273;
export const CONSOLE_PORT = 5274;

export const API_URL = `http://localhost:${API_PORT}`;
export const PORTAL_URL = `http://localhost:${PORTAL_PORT}`;
export const CONSOLE_URL = `http://localhost:${CONSOLE_PORT}`;

/** Where the fake file storage's links point; fixtures.ts answers them with a receipt image. */
export const FILE_STORAGE_ORIGIN = "http://fake-storage.local";

export const DATABASE_URL =
  process.env.E2E_DATABASE_URL ?? "postgres://turftap:turftap@127.0.0.1:5433/turftap_e2e";

/** The API's settings for a run: every outside service is its fake, whatever `.env` says. */
export const API_ENV = {
  NODE_ENV: "development",
  PORT: String(API_PORT),
  LOG_LEVEL: "warn",
  DATABASE_URL,
  CORS_ORIGINS: `${PORTAL_URL},${CONSOLE_URL}`,
  CONSOLE_URL,
  AUTH_PROVIDER: "fake",
  STORAGE_PROVIDER: "fake",
  MESSAGING_PROVIDER: "fake",
  SMS_PROVIDER: "fake",
  RECEIPT_READER: "fake",
  ASSISTANT_API_KEY: "e2e-assistant-key-at-least-32-characters",
};
