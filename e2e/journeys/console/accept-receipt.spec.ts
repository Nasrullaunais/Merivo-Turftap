import { bookingWithReceipt, resourceId, venueTime } from "../../api";
import { expect, expectAccessible, test } from "../../fixtures";
import { openTomorrowAt, signInAsFrontDesk } from "../../console";

// The phone and desktop runs share one database, so each books its own customer and time.
const CUSTOMERS = {
  phone: { phone: "+94771239201", name: "Ishara Gunasekara", time: "19:00", shown: "19:00–20:00" },
  desktop: { phone: "+94771239202", name: "Ravindu Perera", time: "21:00", shown: "21:00–22:00" },
};

test.describe("PAY-04 PAY-07 Front Desk checks a receipt", () => {
  test("acceptingTheReceiptConfirmsTheBooking", async ({ page, request, layout }) => {
    const customer = CUSTOMERS[layout];
    await bookingWithReceipt(request, {
      ...customer,
      resourceId: await resourceId(request, "Futsal Court 2"),
      startsAt: venueTime(1, customer.time),
    });

    await signInAsFrontDesk(page);
    await page.goto("/receipt-checks");
    const row = page.getByRole("button", { name: customer.name });
    await expect(row).toBeVisible();
    await expectAccessible(page);

    await row.click();
    const receipt = page.getByRole("article", { name: "Transfer Receipt" });
    await expect(receipt.getByRole("heading", { name: customer.name })).toBeVisible();
    await expect(receipt.getByRole("region", { name: "What the AI read" })).toBeVisible();
    await expectAccessible(page);

    await receipt.getByRole("button", { name: "Accept" }).click();
    // Other runs' receipts may still wait (a note names this one) or not ("All caught up").
    await expect(
      page.getByText(`Accepted ${customer.name}`).or(page.getByText("1 accepted")).first(),
    ).toBeVisible();
    await expect(row).toHaveCount(0);
    await expectAccessible(page);

    await openTomorrowAt(page, "Kick Off Arena");
    await expect(
      page.getByRole("button", { name: `Confirmed ${customer.shown} ${customer.name}` }),
    ).toBeVisible();
    await expectAccessible(page);
  });
});
