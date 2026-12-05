import type { Page } from "@playwright/test";

import { expect } from "./fixtures";

/** The seeded Front Desk, who works at every venue of the demo tenant. */
export async function signInAsFrontDesk(page: Page): Promise<void> {
  await page.goto("/sign-in");
  await page.getByRole("textbox", { name: "Phone number" }).fill("077 000 0003");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Today", level: 1 })).toBeVisible();
}

/** Opens the day after today at one venue on the booking calendar. */
export async function openTomorrowAt(page: Page, venue: string): Promise<void> {
  await page.goto("/calendar");
  await page.getByRole("radiogroup", { name: "Venue" }).getByText(venue, { exact: true }).click();
  await page.getByRole("button", { name: "Next day" }).click();
}

/** The seeded Owner, who may change prices. */
export async function signInAsOwner(page: Page): Promise<void> {
  await page.goto("/sign-in");
  await page.getByRole("textbox", { name: "Phone number" }).fill("077 000 0001");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Today", level: 1 })).toBeVisible();
}
