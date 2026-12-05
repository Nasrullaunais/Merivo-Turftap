// Scene 8: a customer finds a free time on the venue's own booking page. Needs `bun run demo`.
import { Take } from "./recorder";

const PORTAL_URL = "http://localhost:5173/?tenant=riders";
const LOOK_MS = 1_200;

const take = await Take.open("portal");
const { page } = take;
await page.goto(PORTAL_URL);
await page.getByText("Riders Arena").first().waitFor();
await take.pause(1_500);

await take.start();
await take.pause(LOOK_MS);
const venue = page.getByText("Riders Arena").first();
await take.scrollTo(venue);
await take.tap(venue);
await take.pause(LOOK_MS);
const sport = page.getByText("Futsal & cricket").last();
await take.scrollTo(sport);
await take.tap(sport);
await take.pause(LOOK_MS);
await take.tap(page.getByText("Court A").first());
await take.pause(LOOK_MS);

// Tomorrow, as today may have no times left when this is recorded.
take.mark("pick-day");
await take.tap(page.getByRole("button", { name: /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) / }).first());
await take.pause(LOOK_MS);
const times = page.getByRole("button", { name: /\d{1,2}:\d{2}/ });

take.mark("pick-time");
const evening = times.filter({ hasText: /6:00\s*PM\s*LKR/ }).first();
await take.scrollTo(evening);
await take.tap(evening);
await take.pause(2_500);

const log = await take.finish();
console.log(`\nSaved ${log.duration}s of video and ${log.actions.length} actions`);
