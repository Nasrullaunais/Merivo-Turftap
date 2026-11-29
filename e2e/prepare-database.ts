// Gives each run a brand new database with the demo data, so leftovers never change a result.
import pg from "pg";

import { DATABASE_URL } from "./settings";

const name = new URL(DATABASE_URL).pathname.slice(1);
const server = new URL(DATABASE_URL);
server.pathname = "/postgres";

const admin = new pg.Client({ connectionString: server.toString() });
await admin.connect();
await admin.query(`DROP DATABASE IF EXISTS ${pg.escapeIdentifier(name)} WITH (FORCE)`);
await admin.query(`CREATE DATABASE ${pg.escapeIdentifier(name)}`);
await admin.end();

for (const script of ["migrate", "seed"]) {
  const run = Bun.spawnSync(["bun", `scripts/${script}.ts`], {
    cwd: `${import.meta.dir}/../apps/api`,
    stdio: ["ignore", "inherit", "inherit"],
  });
  if (run.exitCode !== 0) throw new Error(`${script} failed`);
}
