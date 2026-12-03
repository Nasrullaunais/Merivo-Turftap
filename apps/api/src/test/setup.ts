// Runs before every test file (bunfig.toml). Tests never touch the development database.
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgres://turftap:turftap@127.0.0.1:5433/turftap_test";
process.env.LOG_LEVEL ??= "silent";
process.env.AUTH_CACHE_SECONDS = "0";
process.env.REQUEST_LIMITS = "off";
process.env.AUTH0_HOOK_SECRET = "test-hook-secret";
process.env.ASSISTANT_API_KEY = "test-assistant-key-at-least-32-characters";

const { runMigrations } = await import("../lib/db/migrate");
const { claimEmptyDatabase } = await import("./empty-database");
const { installPorts } = await import("../ports");
const { testPorts } = await import("./ports");
const { startJobs } = await import("../lib/jobs");
await import("../app");

await runMigrations(process.env.DATABASE_URL);
await claimEmptyDatabase(process.env.DATABASE_URL);
installPorts(testPorts);
// The app is loaded first so every module's job has a queue. Nothing works the queues:
// a test runs a job's handler itself when it needs the effect.
await startJobs({ work: false });
