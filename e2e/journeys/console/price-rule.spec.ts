import { signInAsOwner } from "../../console";
import { expect, test } from "../../fixtures";

// The phone and desktop runs share one database, so each prices its own court.
const COURTS = { phone: 1, desktop: 2 };
/** Long enough for the form to fold shut and every card to finish sliding. */
const SETTLE_MS = 1500;
const SLACK_PX = 2;

type Spot = { x: number; y: number };
type Frame = Record<string, Spot>;

test.describe("VEN-05 Owner adds a Price Rule", () => {
  test("addingRuleSlidesTheOtherCardsStraightToTheirNewPlace", async ({ page, layout }) => {
    await signInAsOwner(page);
    await page.goto(`/resources/${COURTS[layout]}`);
    const cards = page.getByRole("list", { name: "Price Rules" });
    await expect(cards.getByRole("listitem")).toHaveCount(2);

    await page.getByRole("button", { name: "Add a Price Rule" }).click();
    await page.getByRole("button", { name: "Weekdays", exact: true }).click();
    await page.getByRole("button", { name: "Next" }).first().click();
    await page.getByRole("button", { name: "Next" }).first().click();
    await page.getByRole("radiogroup", { name: "Price per slot" }).locator("label").first().click();

    // Every frame, where each card is drawn inside the list.
    await page.evaluate(() => {
      const frames: Record<string, { x: number; y: number }>[] = [];
      (window as unknown as { frames_: typeof frames }).frames_ = frames;
      const watch = () => {
        const list = document.querySelector('ul[aria-label="Price Rules"]');
        if (list) {
          const origin = list.getBoundingClientRect();
          const frame: (typeof frames)[number] = {};
          for (const card of list.querySelectorAll<HTMLElement>(":scope > li")) {
            const spot = card.getBoundingClientRect();
            frame[card.dataset.glide!] = { x: spot.x - origin.x, y: spot.y - origin.y };
          }
          frames.push(frame);
        }
        requestAnimationFrame(watch);
      };
      watch();
    });
    await page.getByRole("button", { name: "Add Price Rule" }).click();
    await expect(cards.getByRole("listitem")).toHaveCount(3);
    await page.waitForTimeout(SETTLE_MS);
    const frames = await page.evaluate(() => (window as unknown as { frames_: Frame[] }).frames_);

    const before = frames[0]!;
    const after = frames.at(-1)!;
    for (const key of Object.keys(before)) {
      const from = before[key]!;
      const to = after[key]!;
      const strays = frames
        .map((frame) => frame[key]!)
        .filter(
          (spot) =>
            spot.x < Math.min(from.x, to.x) - SLACK_PX ||
            spot.x > Math.max(from.x, to.x) + SLACK_PX ||
            spot.y < Math.min(from.y, to.y) - SLACK_PX ||
            spot.y > Math.max(from.y, to.y) + SLACK_PX,
        );
      expect(strays, `card ${key} left the way from its old place to its new one`).toEqual([]);
    }
  });
});
