import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// A path, not the package name, so Vite bundles this TypeScript instead of handing it to Node.
import { brandSplashPlugin } from "../../packages/ui/src/brand/splash";
import shell from "./src/i18n/en/shell";

const API_TARGET = process.env.TURFTAP_API_URL ?? "http://localhost:3000";
const JOURNEY_TEST_TIME_LIMIT_MS = 15_000;

export default defineConfig({
  plugins: [
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    brandSplashPlugin({ label: shell.loading }),
  ],
  server: {
    port: 5174,
    strictPort: true,
    proxy: { "/v1": { target: API_TARGET, changeOrigin: true } },
  },
  test: {
    environment: "jsdom",
    // CI runs every package's tests at once on two cores, and a file's first test also loads its page.
    testTimeout: JOURNEY_TEST_TIME_LIMIT_MS,
    setupFiles: "./src/test/setup.ts",
    css: false,
    // `bun run test` runs both apps and the API at once; all cores each made slow tests time out.
    maxWorkers: "50%",
    // Far from the venues' Colombo time, so code that uses the browser's time zone by mistake fails.
    env: { TZ: "America/New_York" },
  },
});
