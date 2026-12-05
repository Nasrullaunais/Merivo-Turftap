// Scene 6: the owner sees a receipt for too little, then one sent before. Run after receipt.ts
// in the same `bun run demo`, with `bun --env-file=../../.env`.
import { venueTime } from "../../demo/settings";
import { Take } from "./recorder";
import { bookAndSendReceipt, openConsole, resourceId } from "./staff";

// Ashan's receipt from scene 5, sent again by someone else for another booking.
const ASHANS_RECEIPT = `${import.meta.dir}/../../demo/receipts/Receipt LKR 3,500.png`;
const DILAN = { name: "Dilan Fernando", phone: "+94771460099" };
const READ_MS = 2_500;

await bookAndSendReceipt(
  DILAN,
  { resourceId: await resourceId("Court B"), startsAt: venueTime(2, "18:00") },
  ASHANS_RECEIPT,
);

const take = await Take.open("receipt-problems");
const staff = await openConsole(take, "/receipt-checks");
await take.start();
await take.pause(1_000);

take.mark("short");
await take.tap(staff.getByText("Kavindu Senanayake", { exact: true }));
await take.pause(READ_MS);
await take.tap(staff.getByLabel("Back to the list"));
await take.pause(800);

take.mark("used-before");
await take.tap(staff.getByText(DILAN.name, { exact: true }));
await take.pause(READ_MS);

const log = await take.finish();
console.log(`\nSaved ${log.duration}s of video and ${log.actions.length} actions`);
