// Scene 4: a customer asks in Sinhala and the Assistant answers in Sinhala. Needs `bun run demo`.
import { newCustomerPhone, openChat } from "./chat";
import { Take } from "./recorder";

// "Is there a court free tomorrow night at 8?"
const QUESTION = "හෙට රෑ 8ට court එකක් තියෙනවද?";

const take = await Take.open("sinhala");
const chat = await openChat(take, newCustomerPhone());

await take.start();
await take.pause(1_200);
take.mark("ask");
await chat.send(QUESTION);
await chat.replies();

await take.pause(2_500);
const log = await take.finish();
console.log(`\nSaved ${log.duration}s of video and ${log.actions.length} actions`);
