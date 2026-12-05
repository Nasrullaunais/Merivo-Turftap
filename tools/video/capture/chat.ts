// Drives the chat emulator like a customer would, reacting to whatever the Assistant answers.
import type { Take } from "./recorder";

const EMULATOR_URL = "http://localhost:5175";
export const BUSINESS_ID = "100000000000001";
const QUIET_MS = 3_000;
const REPLY_TIMEOUT_MS = 90_000;
const MAX_TURNS = 6;

/** The customer in scenes 3 and 5. They give their name up front to save a step on screen. */
export const ASHAN = {
  question: "Hi, this is Ashan! Is there a futsal court free tomorrow at 8pm, for an hour?",
  court: "Court A please",
  name: "Ashan Perera",
};

/** A new number each take, so the Assistant meets a new customer. */
export const newCustomerPhone = () =>
  `+9477${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;

export type Chat = Awaited<ReturnType<typeof openChat>>;

export async function openChat(take: Take, phone: string) {
  const { page } = take;
  const query = new URLSearchParams({ business: BUSINESS_ID, phone, name: "Riders" });
  await page.goto(`${EMULATOR_URL}/?${query}`);
  await page.waitForLoadState("networkidle");

  const message = page.getByRole("textbox", { name: "Message" });
  const received = page.locator(".msg--rx:not(:has(.bubble--typing))");

  async function send(text: string) {
    await take.type(message, text);
    await take.tap(page.getByRole("button", { name: "Send", exact: true }).last());
  }

  /** Waits for the Assistant to answer and go quiet, then returns its new messages. */
  async function replies() {
    const before = await received.count();
    return take.wait(async () => {
      const deadline = Date.now() + REPLY_TIMEOUT_MS;
      let count = before;
      let quietSince = Date.now();
      while (Date.now() < deadline) {
        await page.waitForTimeout(250);
        const now = await received.count();
        if (now !== count) {
          if (count === before) take.mark("reply");
          [count, quietSince] = [now, Date.now()];
        }
        if (count > before && Date.now() - quietSince > QUIET_MS) {
          await take.show(received, before);
          const texts = await received
            .locator(".bubble")
            .evaluateAll(
              (bubbles, from) => bubbles.slice(from).map((b) => b.textContent ?? ""),
              before,
            );
          console.log(`\nAssistant:\n${texts.join("\n---\n")}`);
          return texts;
        }
      }
      throw new Error("The Assistant didn't answer in time");
    });
  }

  /** Taps "Yes" on the latest message, or returns false when it has no such button. */
  async function tapYes() {
    const yes = received.last().locator(".buttons__one").filter({ hasText: /^yes/i });
    if (!(await yes.count())) return false;
    take.mark("say-yes");
    await take.tap(yes);
    return true;
  }

  /** Books after the opening question until the bank details arrive, whatever the Assistant asks. */
  async function book(answers: { court: string; name: string }) {
    let courtGiven = false;
    for (let turn = 0; turn < MAX_TURNS; turn++) {
      const texts = await replies();
      const latest = received.last();
      if (texts.some((t) => /Pay LKR/.test(t))) {
        take.mark("bank-details");
        return;
      }
      const list = latest.locator(".bubble__list");
      const buttons = latest.locator(".buttons__one");
      if (await list.count()) {
        take.mark("pick-court");
        await take.tap(list);
        const sheet = page.getByRole("dialog");
        await take.tap(sheet.locator(".sheet__row").first());
        await take.tap(sheet.getByRole("button", { name: "Send" }));
      } else if (await tapYes()) {
        continue;
      } else if (await buttons.count()) {
        take.mark("pick-court");
        await take.tap(buttons.first());
      } else if (texts.at(-1)!.includes("?") && !courtGiven) {
        take.mark("pick-court");
        courtGiven = true;
        await send(answers.court);
      } else if (texts.some((t) => /name/i.test(t))) {
        take.mark("give-name");
        await send(answers.name);
      } else {
        throw new Error("Don't know how to answer that; see the messages above");
      }
    }
    throw new Error(`No bank details after ${MAX_TURNS} turns`);
  }

  /** Sends a saved picture with the paperclip, the way a customer shares a receipt. */
  async function sendPhoto(path: string) {
    const chooser = page.waitForEvent("filechooser");
    await take.tap(page.getByRole("button", { name: "Send a file" }));
    await (await chooser).setFiles(path);
  }

  return { page, received, send, replies, tapYes, book, sendPhoto };
}
