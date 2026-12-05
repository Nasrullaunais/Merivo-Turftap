import { speak } from "./speak";

const OPENING =
  "It's eleven at night, and your phone is still buzzing. Is the court free at eight? Did you get my money? Bookings in one chat, receipts in another, and a notebook holding it all together.";
const STYLE = "warm, calm and confident, like a friend explaining something useful; never salesy";

const VOICES = process.argv.slice(2);

await Promise.all(
  VOICES.map(async (voice) => {
    await speak({ text: OPENING, voice, style: STYLE }, `out/voice-samples/${voice}.wav`);
    console.log(`out/voice-samples/${voice}.wav`);
  }),
);
