// Scene 3: a new customer books a futsal court on WhatsApp. Needs `bun run demo` running.
import { ASHAN, newCustomerPhone, openChat } from "./chat";
import { Take } from "./recorder";

const take = await Take.open("whatsapp-booking");
const chat = await openChat(take, newCustomerPhone());

await take.start();
await take.pause(1_500);
take.mark("ask");
await chat.send(ASHAN.question);
await chat.book(ASHAN);

await take.pause(2_500);
const log = await take.finish();
console.log(`\nSaved ${log.duration}s of video and ${log.actions.length} actions`);
