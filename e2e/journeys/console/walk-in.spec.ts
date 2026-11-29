import { expect, expectAccessible, test } from "../../fixtures";
import { openTomorrowAt, signInAsFrontDesk } from "../../console";

// The phone and desktop runs share one database, so each books its own table.
const WALK_INS = {
  phone: { table: "Pool Table 2", phone: "077 123 9301", name: "Sahan Wijesinghe" },
  desktop: { table: "Pool Table 1", phone: "077 123 9302", name: "Nadeesha Fonseka" },
};

test.describe("BKG-04 Front Desk books a walk-in", () => {
  test("bookingFromTheCalendarShowsItConfirmed", async ({ page, layout }) => {
    const walkIn = WALK_INS[layout];
    await signInAsFrontDesk(page);
    await openTomorrowAt(page, "Cue Club Kandy");
    await expectAccessible(page);

    await page
      .getByRole("button", { name: new RegExp(`^Free: ${walkIn.table}, .*, 18:00$`) })
      .click();
    const dialog = page.getByRole("dialog", { name: "Walk-in booking" });
    await expect(dialog).toContainText("18:00–18:30");
    await dialog.getByRole("button", { name: "New customer" }).click();
    await dialog.getByRole("textbox", { name: /^Phone number/ }).fill(walkIn.phone);
    await dialog.getByRole("textbox", { name: /^Name/ }).fill(walkIn.name);
    await dialog.getByText("Paid in cash", { exact: true }).click();
    await expect(dialog.getByRole("radio", { name: "Paid in cash" })).toBeChecked();
    await expectAccessible(page);
    await dialog.getByRole("button", { name: "Book" }).click();

    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole("button", { name: `Confirmed 18:00–18:30 ${walkIn.name}` }),
    ).toBeVisible();
    await expectAccessible(page);
  });
});
