// `bun run demo`: a fresh "Riders" demo with every app running. Ctrl+C stops it all.
// It uses its own database, so your usual local data is left alone.
import { mkdirSync, rmSync } from "node:fs";

import { $, SQL, type Subprocess } from "bun";

import { populate } from "./populate";
import { drawReceipts } from "./receipts";
import {
  API_PORT,
  API_URL,
  BUSINESS_NAME,
  CONSOLE_PORT,
  CUSTOMER_PHONE,
  EMULATOR_PORT,
  FRONT_DESK_PHONE,
  LOGS_DIR,
  OWNER_PHONE,
  PORTAL_PORT,
  RECEIPTS_DIR,
  TENANT_SLUG,
  WHATSAPP_PHONE_NUMBER_ID,
} from "./settings";

const ROOT = `${import.meta.dir}/../..`;
const DEMO_DATABASE = "turftap_demo";
const START_WAIT_MS = 60_000;
const N8N_CHAT_TABLES =
  "n8n_chat_histories, assistant_chat_offers, assistant_inbox, fake_meta_messages, fake_meta_media, fake_meta_reads";

const step = (text: string) => console.log(`• ${text}`);
const env = process.env;
const databaseUrl = (name: string) => {
  const url = new URL(env.DATABASE_URL!);
  url.pathname = `/${name}`;
  return url.toString();
};

async function portBusy(port: number) {
  const reply = await fetch(`http://localhost:${port}`).catch(() => undefined);
  return reply !== undefined;
}

for (const port of [API_PORT, PORTAL_PORT, CONSOLE_PORT, EMULATOR_PORT]) {
  if (await portBusy(port)) {
    console.error(`Port ${port} is in use. Stop \`bun run dev\` and \`bun run emulator\` first.`);
    process.exit(1);
  }
}

step("Starting Docker services (Postgres, file storage, n8n)");
await $`docker compose up -d --wait`.cwd(ROOT).quiet();

step(`Making a fresh ${DEMO_DATABASE} database`);
const admin = new SQL(databaseUrl("postgres"));
await admin.unsafe(`DROP DATABASE IF EXISTS ${DEMO_DATABASE} WITH (FORCE)`);
await admin.unsafe(`CREATE DATABASE ${DEMO_DATABASE}`);
await admin.close();

const apiEnv = {
  ...env,
  DATABASE_URL: databaseUrl(DEMO_DATABASE),
  PORT: String(API_PORT),
  LOG_LEVEL: "warn",
  AUTH_PROVIDER: "fake",
  STORAGE_PROVIDER: "s3",
  MESSAGING_PROVIDER: "fake",
  RECEIPT_READER: "gemini",
};
for (const script of ["migrate", "demo-seed"]) {
  await $`bun scripts/${script}.ts`.cwd(`${ROOT}/apps/api`).env(apiEnv).quiet();
}

step("Clearing old chats from the WhatsApp Assistant");
await $`docker compose exec -T postgres psql -q -U turftap -d n8n -c ${`TRUNCATE ${N8N_CHAT_TABLES}`}`
  .cwd(ROOT)
  .quiet();

rmSync(LOGS_DIR, { recursive: true, force: true });
mkdirSync(LOGS_DIR, { recursive: true });
const children: Subprocess[] = [];
function run(name: string, cmd: string[], cwd: string) {
  const log = Bun.file(`${LOGS_DIR}/${name}.log`);
  children.push(Bun.spawn(cmd, { cwd, env: apiEnv, stdout: log, stderr: log }));
}
// Also runs when a step fails, so no app is left holding its port.
process.on("exit", () => {
  for (const child of children) child.kill();
});
process.on("SIGINT", () => {
  console.log("\nDemo stopped.");
  process.exit(0);
});

async function waitFor(url: string) {
  const deadline = Date.now() + START_WAIT_MS;
  while (Date.now() < deadline) {
    if ((await fetch(url).catch(() => undefined))?.ok) return;
    await Bun.sleep(500);
  }
  throw new Error(`${url} did not start. See ${LOGS_DIR}`);
}

step("Starting the API (real receipt reader, files kept on disk)");
run("api", ["bun", "src/main.ts"], `${ROOT}/apps/api`);
await waitFor(`${API_URL}/health/ready`);

step("Filling the week with bookings and receipts (about a minute)");
mkdirSync(`${import.meta.dir}/.work`, { recursive: true });
const made = await populate();
rmSync(`${import.meta.dir}/.work`, { recursive: true, force: true });
step(`${made} bookings added`);

step("Drawing Transfer Receipts for the live demo");
rmSync(RECEIPTS_DIR, { recursive: true, force: true });
mkdirSync(RECEIPTS_DIR, { recursive: true });
const arenaAccount = {
  bank: "Bank of Ceylon",
  accountName: "Riders Sports (Pvt) Ltd",
  accountNumber: "0081 4455 920",
};
await drawReceipts(
  [2500, 3500, 1500].map((rupees) => ({
    path: `${RECEIPTS_DIR}/Receipt LKR ${rupees.toLocaleString("en-US")}.png`,
    receipt: { rupees, payer: "A. Perera", ...arenaAccount },
  })),
);

step("Starting the public page, the Staff Console and the chat emulator");
run(
  "portal",
  ["bunx", "vite", "--port", String(PORTAL_PORT), "--strictPort"],
  `${ROOT}/apps/portal`,
);
run(
  "console",
  ["bunx", "vite", "--port", String(CONSOLE_PORT), "--strictPort"],
  `${ROOT}/apps/console`,
);
run(
  "emulator",
  ["bunx", "vite", "--port", String(EMULATOR_PORT), "--strictPort"],
  `${ROOT}/tools/chat-emulator`,
);
await Promise.all(
  [PORTAL_PORT, CONSOLE_PORT, EMULATOR_PORT].map((port) => waitFor(`http://localhost:${port}`)),
);

const chat = new URLSearchParams({
  business: WHATSAPP_PHONE_NUMBER_ID,
  phone: CUSTOMER_PHONE,
  name: BUSINESS_NAME,
});
console.log(`
${BUSINESS_NAME} demo is ready. Walkthrough: tools/demo/README.md

  WhatsApp (chat emulator)  http://localhost:${EMULATOR_PORT}/?${chat}
  Staff Console             http://localhost:${CONSOLE_PORT}   sign in: Owner ${OWNER_PHONE}, Front Desk ${FRONT_DESK_PHONE}
  Public page               http://localhost:${PORTAL_PORT}/?tenant=${TENANT_SLUG}

  Receipts to send in the chat: ${RECEIPTS_DIR}
  Logs: ${LOGS_DIR}

Press Ctrl+C to stop.`);
