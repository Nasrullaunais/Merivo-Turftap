// Builds the portal and console and serves them through Caddy with infra/web/app.caddy, so the
// journeys run under the server's security headers. Caddy is the image infra/web/Dockerfile uses.
import { API_PORT, CONSOLE_PORT, FILE_STORAGE_ORIGIN, PORTAL_PORT } from "./settings";

const ROOT = `${import.meta.dir}/..`;
const CONTAINER = "turftap-e2e-web";

for (const app of ["portal", "console"]) {
  const build = Bun.spawnSync(["bunx", "vite", "build"], {
    cwd: `${ROOT}/apps/${app}`,
    stdio: ["ignore", "ignore", "inherit"],
  });
  if (build.exitCode !== 0) throw new Error(`The ${app} build failed`);
}

const dockerfile = await Bun.file(`${ROOT}/infra/web/Dockerfile`).text();
const image = /^FROM (caddy:\S+-alpine)$/m.exec(dockerfile)?.[1];
if (!image) throw new Error("No Caddy image found in infra/web/Dockerfile");

const removeContainer = () =>
  Bun.spawnSync(["docker", "rm", "--force", CONTAINER], { stdio: ["ignore", "ignore", "ignore"] });
removeContainer();

const mount = (from: string, to: string) => ["--volume", `${ROOT}/${from}:${to}:ro`];
const caddy = Bun.spawn(
  [
    "docker",
    "run",
    "--rm",
    "--name",
    CONTAINER,
    "--network",
    "host",
    ...mount("e2e/Caddyfile", "/etc/caddy/Caddyfile"),
    ...mount("infra/web/app.caddy", "/etc/caddy/app.caddy"),
    ...mount("apps/portal/dist", "/srv/portal"),
    ...mount("apps/console/dist", "/srv/console"),
    "--env",
    `PORTAL_PORT=${PORTAL_PORT}`,
    "--env",
    `CONSOLE_PORT=${CONSOLE_PORT}`,
    "--env",
    `API_UPSTREAM=localhost:${API_PORT}`,
    "--env",
    `S3_ENDPOINT=${FILE_STORAGE_ORIGIN}`,
    image,
    "caddy",
    "run",
    "--adapter",
    "caddyfile",
    "--config",
    "/etc/caddy/Caddyfile",
  ],
  { stdio: ["ignore", "inherit", "inherit"] },
);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    removeContainer();
    process.exit(0);
  });
}
process.exit(await caddy.exited);
