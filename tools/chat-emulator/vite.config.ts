import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

const REPO_ROOT = "../..";
const EMULATOR_PORT = 5175;

/** The app secret from .env, for signing; Caddy serves the same file on the demo server. */
function emulatorSettings(appSecret: string): Plugin {
  return {
    name: "emulator-settings",
    configureServer(server) {
      server.middlewares.use("/emulator-settings.json", (_req, res) => {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ appSecret }));
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, REPO_ROOT, "");
  return {
    plugins: [react(), emulatorSettings(env.WHATSAPP_APP_SECRET ?? "")],
    server: {
      port: EMULATOR_PORT,
      strictPort: true,
      proxy: {
        "/webhook": { target: `http://localhost:${env.N8N_PORT ?? 5679}`, changeOrigin: true },
      },
    },
  };
});
