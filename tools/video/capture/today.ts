// Scene 7: the owner's day on the Today page, then a walk-in booked from the calendar in a few
// taps. Needs a fresh `bun run demo`; run with `bun --env-file=../../.env`.
import { venueTime } from "../../demo/settings";
import { Take } from "./recorder";
import { database, DEMO_DATABASE, openConsole } from "./staff";

// A busy Saturday evening, whatever the hour of recording: the page's clock is set to it.
const EVENING = venueTime(0, "17:52");
const RECEIPT_AGES_MIN = [6, 14, 23];
const LOOK_MS = 1_400;
// A walk-in for the slot starting in a few minutes; a re-take in the same demo needs another one.
const WALK_IN_SLOT = process.env.WALK_IN_SLOT ?? "Free: Court B";
const WALK_IN_TIME = process.env.WALK_IN_TIME ?? "18:00";
const CUSTOMER = "Thilini Abeysekera";

// Receipts waiting for a check arrived minutes ago, as they would have that evening.
const demo = database(DEMO_DATABASE);
const waiting: { id: number }[] =
  await demo`SELECT id FROM payments WHERE status = 'PENDING_CHECK' ORDER BY id`;
for (const [i, { id }] of waiting.entries()) {
  const age = RECEIPT_AGES_MIN[i % RECEIPT_AGES_MIN.length]! * 60_000;
  await demo`UPDATE payments SET created_at = ${new Date(EVENING.getTime() - age)} WHERE id = ${id}`;
}
await demo.close();

const take = await Take.open("today");
await take.setClock(EVENING);
const page = await openConsole(take, "/");
await take.start();
await take.pause(LOOK_MS);

take.mark("needs-you");
await take.scrollTo(page.getByText("Needs you", { exact: true }));
await take.pause(LOOK_MS);

take.mark("now-next");
await take.scrollTo(page.getByText("Now and next", { exact: true }));
await take.pause(LOOK_MS);

take.mark("earned");
await take.scrollTo(page.getByText("Money taken", { exact: true }));
await take.pause(LOOK_MS);

take.mark("calendar");
await take.scrollTo(page.getByText("Good evening", { exact: false }));
await take.tap(page.getByRole("button", { name: "Menu" }));
await take.tap(page.getByRole("link", { name: "Calendar" }).first());
await take.wait(() =>
  page.getByLabel(new RegExp(`^${WALK_IN_SLOT}, .*, ${WALK_IN_TIME}$`)).waitFor(),
);
await take.pause(LOOK_MS);

take.mark("walk-in");
await take.tap(page.getByLabel(new RegExp(`^${WALK_IN_SLOT}, .*, ${WALK_IN_TIME}$`)));
const form = page.getByRole("dialog");
await take.tap(form.getByRole("button", { name: new RegExp(CUSTOMER) }));
await take.tap(form.getByText("Paid in cash", { exact: true }));
await take.tap(form.getByRole("button", { name: "Book", exact: true }));
take.mark("booked");
await take.pause(2_500);

const log = await take.finish();
console.log(`\nSaved ${log.duration}s of video and ${log.actions.length} actions`);
