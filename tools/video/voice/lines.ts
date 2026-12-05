// Makes the voice-over, one file per part, plus when each phrase is spoken for the captions.
// Each part is spoken on its own, so a scene can start it at its moment without cutting a word.
// Usage: bun --env-file=../../.env voice/lines.ts [ids to make again: "booking" or "booking.2"]
import { existsSync } from "node:fs";

import { partFile } from "./files";
import { speak } from "./speak";

export const VOICE = "Achird";
const STYLE =
  "calm, grounded and sincere, like a trusted friend giving useful advice; understated, not cheerful, not upbeat, never salesy";
const SRI_LANKAN_NAMES =
  "; say the language names the Sri Lankan way: Sinhala as 'SING-huh-luh' (first syllable like 'sing'), Tamil as 'THUH-mil' with a soft dental th";

/** A part of a line. `say` is what the voice reads when the caption spelling is mispronounced. */
type Part = string | { text: string; say: string; style: string };

export const LINES = {
  problem: [
    "It's eleven at night, and your phone is still buzzing.",
    "Is the court free at eight? Did you get my money?",
    "Bookings in one chat, receipts in another, and a notebook holding it all together.",
  ],
  meet: ["Meet TurfTap. Bookings and payments, handled for you, right inside WhatsApp."],
  booking: [
    "Your customers message you, just like they always do. No app to download, no forms to fill.",
    "The TurfTap Assistant answers with your real free times and prices.",
    "They tap a court, say yes, and it's booked.",
    "Your bank details go out right away. And you didn't lift a finger.",
  ],
  languages: [
    {
      text: "In English, Sinhala or Tamil.",
      say: "In English, Singhala or Thamil.",
      style: STYLE + SRI_LANKAN_NAMES,
    },
    "Any time, day or night.",
  ],
  receipt: [
    "Then they send the transfer receipt, right in the chat.",
    "TurfTap's AI reads the amount, date, bank and reference, and checks it against the booking.",
    "All you do is tap Accept.",
    "Your customer hears back straight away.",
  ],
  problems: ["Paid too little?", "Or sent an old receipt? You'll see it straight away."],
  today: [
    "Your whole day on one screen: what needs you, who's coming next, and what you've earned.",
    "Walk-ins take just a few taps.",
  ],
  portal: [
    "Plus your own booking page, for customers who'd rather tap a link.",
    "They pick a day and a time, and book.",
  ],
  close: [
    "Fewer calls. No lost receipts. Every slot paid.",
    "TurfTap. Less time on the phone, more time running your venue.",
  ],
} as const satisfies Record<string, readonly Part[]>;

export type LineId = keyof typeof LINES;

export interface Phrase {
  text: string;
  start: number;
  end: number;
}

export interface PartTiming {
  duration: number;
  phrases: Phrase[];
}

export interface LineTiming {
  parts: PartTiming[];
}

const SILENCE_DB = -35;
const SILENCE_MIN_S = 0.12;
// A phrase break snaps to a real pause only if one is this close to where it was expected.
const SNAP_WITHIN_S = 0.6;
// Every part is trimmed to its first and last sound and brought to the same loudness.
const EDGE_DB = -50;
const EDGE_PAD_S = 0.04;
const LOUDNESS_LUFS = -21;
const PEAK_LIMIT = 0.89;

const rawOf = (id: string, part: number) => `out/voice/raw/${id}.${part}.wav`;

const ffmpeg = (args: string[]) => {
  const run = Bun.spawnSync(["ffmpeg", "-hide_banner", "-y", ...args]);
  if (run.exitCode !== 0) throw new Error(run.stderr.toString().slice(-600));
  return run.stderr.toString();
};

/** Trims the silence at both ends and evens out the loudness, so parts sound alike side by side. */
function finish(raw: string, out: string) {
  const trim = `silenceremove=start_periods=1:start_threshold=${EDGE_DB}dB`;
  const trimmed = `${trim},areverse,${trim},areverse,adelay=${EDGE_PAD_S * 1000},apad=pad_dur=${EDGE_PAD_S}`;
  const measured = ffmpeg(["-i", raw, "-af", `${trimmed},ebur128`, "-f", "null", "-"]);
  const summary = measured.slice(measured.lastIndexOf("Summary:"));
  const loudness = Number(/I:\s+(-?[\d.]+) LUFS/.exec(summary)![1]);
  ffmpeg([
    "-i",
    raw,
    "-af",
    `${trimmed},volume=${LOUDNESS_LUFS - loudness}dB,alimiter=limit=${PEAK_LIMIT}:level=false`,
    "-ar",
    "24000",
    out,
  ]);
}

function pausesIn(file: string) {
  const log = ffmpeg([
    "-i",
    file,
    "-af",
    `silencedetect=n=${SILENCE_DB}dB:d=${SILENCE_MIN_S}`,
    "-f",
    "null",
    "-",
  ]);
  const duration = Number(
    /Duration: (\d+):(\d+):([\d.]+)/
      .exec(log)!
      .slice(1)
      .reduce((s, v) => s * 60 + Number(v), 0),
  );
  const starts = [...log.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  const pauses = starts.map((start, i) => ({ start, end: ends[i] ?? duration }));
  return { duration, pauses };
}

/** Splits the line at its punctuation and lines each break up with the nearest pause in the voice. */
export function timePhrases(
  text: string,
  duration: number,
  pauses: { start: number; end: number }[],
): Phrase[] {
  const texts = text.match(/[^,.?!:]+[,.?!:]*/g)!.map((t) => t.trim());
  const leading = pauses[0]?.start === 0 ? pauses[0].end : 0;
  const trailingPause = pauses.at(-1);
  const trailing =
    trailingPause && trailingPause.end >= duration - 0.01 ? trailingPause.start : duration;
  const inner = pauses.filter((p) => p.start > leading && p.end < trailing);
  let charsLeft = texts.reduce((sum, t) => sum + t.length, 0);

  const phrases: Phrase[] = [];
  let start = leading;
  texts.forEach((t, i) => {
    if (i === texts.length - 1) return phrases.push({ text: t, start, end: trailing });
    const expected = start + (t.length / charsLeft) * (trailing - start);
    charsLeft -= t.length;
    const near = inner
      .filter((p) => p.start > start && Math.abs((p.start + p.end) / 2 - expected) < SNAP_WITHIN_S)
      .sort(
        (a, b) =>
          Math.abs((a.start + a.end) / 2 - expected) - Math.abs((b.start + b.end) / 2 - expected),
      )[0];
    phrases.push({ text: t, start, end: near?.start ?? expected });
    start = near?.end ?? expected;
  });
  return phrases;
}

if (import.meta.main) {
  const redo = process.argv.slice(2);
  const ids = Object.keys(LINES) as LineId[];
  await Promise.all(
    ids.map(async (id) => {
      const parts: readonly Part[] = LINES[id];
      const timing: LineTiming = {
        parts: await Promise.all(
          parts.map(async (part, n) => {
            const { text, say, style } =
              typeof part === "string" ? { text: part, say: part, style: STYLE } : part;
            const again = redo.includes(id) || redo.includes(`${id}.${n}`);
            if (!existsSync(rawOf(id, n)) || again)
              await speak({ text: say, voice: VOICE, style }, rawOf(id, n));
            finish(rawOf(id, n), `out/${partFile(id, n)}`);
            const { duration, pauses } = pausesIn(`out/${partFile(id, n)}`);
            return { duration, phrases: timePhrases(text, duration, pauses) };
          }),
        ),
      };
      await Bun.write(`out/voice/${id}.json`, JSON.stringify(timing, null, 2));
      const lengths = timing.parts.map((p) => p.duration.toFixed(1)).join(" + ");
      console.log(`${id.padEnd(10)} ${lengths} s`);
    }),
  );
}
