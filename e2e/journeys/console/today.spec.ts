import { payLaterWalkInToday, resourceId } from "../../api";
import { signInAsFrontDesk } from "../../console";
import { expect, expectAccessible, test } from "../../fixtures";

// The phone and desktop runs share one database, so each books its own court.
const WALK_INS = {
  phone: { court: "Futsal Court 1", phone: "077 123 9401", name: "Chamara Dissanayake" },
  desktop: { court: "Futsal Court 2", phone: "077 123 9402", name: "Sachini Herath" },
};

test.describe("TOD-01 Front Desk collects a Balance from Today", () => {
  test("signInLandsOnToday_andRecordingCashTakesTheBalanceAway", async ({
    page,
    request,
    layout,
  }) => {
    const walkIn = WALK_INS[layout];
    const booked = await payLaterWalkInToday(request, {
      ...walkIn,
      resourceId: await resourceId(request, walkIn.court),
    });
    test.skip(!booked, "No start left today at Kick Off Arena");

    await signInAsFrontDesk(page);
    const balances = page.getByRole("region", { name: "Balances to collect today" });
    const row = balances.getByRole("button", { name: walkIn.name });
    await expect(row).toBeVisible();
    await expectAccessible(page);

    await row.click();
    const dialog = page.getByRole("dialog", { name: walkIn.name });
    await expect(dialog.getByRole("spinbutton", { name: "Amount (LKR)" })).toBeVisible();
    await expectAccessible(page);
    await dialog.getByRole("button", { name: "Record cash" }).last().click();
    await expect(dialog.getByText("Balance", { exact: true }).locator("..")).toContainText("LKR 0");

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: walkIn.name, exact: true })).toHaveCount(0);
    await expectAccessible(page);
  });
});
