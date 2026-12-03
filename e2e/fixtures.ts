import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Page } from "@playwright/test";

import { RECEIPT_FILE } from "./api";
import { FILE_STORAGE_ORIGIN } from "./settings";

/** WCAG 2.2 AA, which docs/architecture/frontend.md promises. */
const WCAG_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

export type Layout = "phone" | "desktop";

export const test = base.extend<{ layout: Layout }>({
  layout: ["phone", { option: true }],
  page: async ({ page }, provide) => {
    // The fake file storage hands out links to a made-up host; show the real receipt there.
    await page.route(`${FILE_STORAGE_ORIGIN}/**`, (route) =>
      route.fulfill({ path: RECEIPT_FILE, contentType: "image/png" }),
    );
    const blocked: string[] = [];
    page.on("console", (message) => {
      if (message.text().includes("Content Security Policy")) blocked.push(message.text());
    });
    await provide(page);
    expect(blocked, "Things the security headers blocked").toEqual([]);
  },
});

export { expect };

/**
 * Runs axe on the page as it is now. Reduced motion is switched on just for the check,
 * so axe reads the settled colours instead of a fade halfway through.
 */
export async function expectAccessible(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_AA)
    // React Aria's hidden announcer briefly points at messages it has already removed.
    .exclude("[data-live-announcer]")
    .analyze();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const problems = violations.map(
    (violation) =>
      `${violation.id}: ${violation.help}\n` +
      violation.nodes
        .map((node) => `    ${node.html.slice(0, 300)}\n      ${node.failureSummary}`)
        .join("\n"),
  );
  // Soft, so one run lists every page's problems and the journey still checks what comes after.
  expect.soft(problems, `Accessibility problems on ${page.url()}`).toEqual([]);
}
