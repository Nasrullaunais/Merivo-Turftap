import { defineConfig, devices } from "@playwright/test";

import type { Layout } from "./fixtures";

import { API_ENV, API_URL, CONSOLE_URL, PORTAL_URL } from "./settings";

const CI = Boolean(process.env.CI);
const SERVER_START_MS = 120_000;
const CADDY_STOP_MS = 5_000;

const phone = (width: number) => ({
  ...devices["Pixel 7"],
  viewport: { width, height: 800 },
});

export default defineConfig<{ layout: Layout }>({
  testDir: "journeys",
  fullyParallel: true,
  forbidOnly: CI,
  reporter: CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { trace: "retain-on-failure", timezoneId: "Asia/Colombo" },
  projects: [
    {
      name: "portal-phone",
      testMatch: "portal/**",
      use: { ...phone(360), baseURL: PORTAL_URL },
    },
    {
      name: "console-phone",
      testMatch: "console/**",
      use: { ...phone(390), baseURL: CONSOLE_URL, layout: "phone" },
    },
    {
      name: "console-desktop",
      testMatch: "console/**",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
        baseURL: CONSOLE_URL,
        layout: "desktop",
      },
    },
  ],
  webServer: [
    {
      command: "bun prepare-database.ts && bun ../apps/api/src/main.ts",
      url: `${API_URL}/health/ready`,
      env: API_ENV,
      timeout: SERVER_START_MS,
    },
    {
      // One Caddy serves both apps; it starts listening on both ports at once.
      command: "bun serve-apps.ts",
      url: CONSOLE_URL,
      timeout: SERVER_START_MS,
      gracefulShutdown: { signal: "SIGTERM", timeout: CADDY_STOP_MS },
    },
  ],
});
