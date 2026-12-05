// Scene 5, recorded as two phones at once: Ashan sends his receipt in the chat, and the owner
// accepts it in the Staff Console. Needs `bun --env-file=../../.env` and a fresh `bun run demo`:
// a second take sends the same receipt again, which TurfTap rightly marks "Used before".
import { ASHAN, newCustomerPhone, openChat } from "./chat";
import { Take } from "./recorder";
import { deliverQueuedMessage, openConsole } from "./staff";

// The advance for a LKR 7,000 evening slot, drawn by `bun run demo` with today's date.
const RECEIPT = `${import.meta.dir}/../../demo/receipts/Receipt LKR 3,500.png`;
const MAX_TURNS = 3;
const READ_CHECKS_MS = 5_000;
const ARRIVAL_TIMEOUT_MS = 120_000;

const chatTake = await Take.open("receipt-chat");
const consoleTake = await Take.open("receipt-console");
const phone = newCustomerPhone();

// Off camera: the booking from scene 3, so the chat ends on the bank details as it did there.
const chat = await openChat(chatTake, phone);
await chat.send(ASHAN.question);
await chat.book(ASHAN);
const staff = await openConsole(consoleTake, "/receipt-checks");

await Promise.all([chatTake.start(), consoleTake.start()]);

// Watches the owner's list while the customer acts: the receipt slides in, then the AI's checks land.
// The Assistant saves him as "Ashan", the name in his first message.
const row = staff.getByText("Ashan", { exact: true });
const reading = staff.getByText("AI still reading");
const arrival = (async () => {
  await row.waitFor({ timeout: ARRIVAL_TIMEOUT_MS });
  consoleTake.mark("receipt-in");
  await reading.waitFor({ state: "detached", timeout: ARRIVAL_TIMEOUT_MS });
  consoleTake.mark("checks-done");
})();

await chatTake.pause(1_500);
chatTake.mark("send-receipt");
await chat.sendPhoto(RECEIPT);
for (let turn = 0; turn < MAX_TURNS; turn++) {
  await chat.replies();
  if (!(await chat.tapYes())) break;
}

await consoleTake.wait(() => arrival);
await consoleTake.pause(1_500);
await consoleTake.tap(row);
consoleTake.mark("checks");
await consoleTake.pause(READ_CHECKS_MS);

const acceptedAt = new Date();
await consoleTake.tap(staff.getByRole("button", { name: "Accept" }));
consoleTake.mark("accepted");
await consoleTake.pause(1_500);

const text = await deliverQueuedMessage(acceptedAt, phone);
console.log(`\nSent as WhatsApp would: ${text}`);
chatTake.mark("confirmed");
await chat.replies();
await chatTake.pause(2_500);

const [chatLog, consoleLog] = await Promise.all([chatTake.finish(), consoleTake.finish()]);
console.log(`\nSaved ${chatLog.duration}s of chat and ${consoleLog.duration}s of console`);
