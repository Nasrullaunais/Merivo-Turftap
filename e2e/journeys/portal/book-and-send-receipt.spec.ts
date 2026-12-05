import { RECEIPT_FILE } from "../../api";
import { expect, expectAccessible, test } from "../../fixtures";

const SMALL_PHONE_PX = 375;
// The shapes fly in, float for 5 seconds, then rest.
const RELICS_SETTLED_MS = 6_000;

test.describe("POR-05 BKG-02 PAY-01 PAY-02 a customer on a phone", () => {
  test("browsesSignsInBooksAndSendsTheReceipt", async ({ page }) => {
    await page.goto("/?tenant=demo");
    await expect(page.getByRole("heading", { name: "What are you up for?" })).toBeVisible();
    await expectAccessible(page);

    await page
      .getByRole("article")
      .filter({ hasText: "Kick Off Arena" })
      .getByRole("link", { name: "Futsal & cricket" })
      .click();
    await expect(page.getByRole("heading", { name: "Pick a court" })).toBeVisible();
    await expectAccessible(page);

    await page.getByRole("link", { name: "Futsal Court 1" }).click();
    const tomorrow = page.getByRole("region", { name: "Pick a day" }).getByRole("button").nth(1);
    await tomorrow.click();
    await expect(tomorrow).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: /^5:00 PM,/ }).click();
    const chosen = page.getByRole("group", { name: "Your time" });
    await expect(chosen).toContainText("5:00 PM");
    await expect(chosen).toContainText("6:00 PM");
    await expectAccessible(page);

    await chosen.getByRole("button", { name: "Book" }).click();
    await page.getByRole("textbox", { name: "Phone number" }).fill("077 123 9001");
    await expectAccessible(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("textbox", { name: "Your name" }).fill("Dilani Perera");
    await expectAccessible(page);
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page.getByRole("heading", { name: "Check your booking" })).toBeVisible();
    await expect(page.getByRole("main")).toContainText("Dilani Perera");
    await expect(page.getByRole("main")).toContainText("5:00 PM – 6:00 PM");
    await expectAccessible(page);
    await page.getByRole("button", { name: "Confirm booking" }).click();

    await expect(page.getByRole("heading", { name: /^Send LKR [\d,]+ to confirm$/ })).toBeVisible();
    await expect(page.getByRole("timer")).toHaveAccessibleName(/left to pay$/);
    await expectAccessible(page);

    await page.getByRole("button", { name: /^Choose your receipt/ }).setInputFiles(RECEIPT_FILE);
    await expect(page.getByRole("img", { name: "Your receipt" })).toBeVisible();
    await expectAccessible(page);
    await page.getByRole("button", { name: "Send receipt" }).click();

    await expect(page.getByRole("heading", { name: "Receipt sent" })).toBeVisible();
    await expect(page.getByRole("main")).toContainText("Waiting for receipt check");
    await expectAccessible(page);

    // M27: the floating shapes on My bookings stay inside a 375px phone.
    await page.setViewportSize({ width: SMALL_PHONE_PX, height: 800 });
    await page.getByRole("link", { name: "My bookings" }).first().click();
    await expect(page.getByRole("heading", { name: "My bookings" })).toBeVisible();
    await page.waitForTimeout(RELICS_SETTLED_MS);
    const sideways = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sideways).toBe(0);
  });
});
