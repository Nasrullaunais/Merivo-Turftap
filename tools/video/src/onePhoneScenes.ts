// Scenes 4, 6 and 8: which parts of each take to show, and when the voice and callouts come in.
// Waits and slow stretches are cut or sped up so the pictures keep pace with the voice.
import type { LineTiming } from "../voice/lines";
import { planTake } from "./TakeScene";
import { shownAt, type Segment, type TakeLog } from "./timeline";

const markAt = (take: TakeLog, label: string) =>
  take.actions.find((a) => a.kind === "mark" && a.label === label)!.at;

/** The first tap at or after `t`, in recording seconds. */
const tapAfter = (take: TakeLog, t: number) =>
  take.actions.find((a) => a.kind === "tap" && a.at >= t)!.at;

const TYPING_SPEED_UP = 2.6;
const REPLY_LEAD_S = 0.8;
const REPLY_READING_S = 2.8;

/** Scene 4: the Sinhala question typed, sent, and its Sinhala answer. */
export function languagesPlan(take: TakeLog, voice: LineTiming, fps: number) {
  const typing = take.actions.find((a) => a.kind === "type")!;
  const send = tapAfter(take, typing.until);
  const reply = markAt(take, "reply");
  const segments: Segment[] = [
    { from: markAt(take, "ask") - 0.2, to: typing.at, rate: 1 },
    { from: typing.at, to: typing.until, rate: TYPING_SPEED_UP },
    { from: typing.until, to: send + 0.5, rate: 1 },
    { from: reply - REPLY_LEAD_S, to: reply + REPLY_READING_S, rate: 1 },
  ];
  const shownReply = shownAt(segments, reply);
  return planTake(take, voice, fps, {
    segments,
    voiceCues: [
      { part: 0, at: 0.4 },
      { part: 1, at: shownReply + 0.3 },
    ],
    callouts: [{ text: "Answers in their language", at: shownReply + 0.4 }],
  });
}

const READ_PROBLEM_S = 2.4;
const SKIM_SPEED_UP = 2;

/** Scene 6: a receipt for too little, then one that was used before. */
export function problemsPlan(take: TakeLog, voice: LineTiming, fps: number) {
  const shortTap = tapAfter(take, markAt(take, "short"));
  const backTap = tapAfter(take, shortTap + 0.1);
  const usedTap = tapAfter(take, markAt(take, "used-before"));
  const segments: Segment[] = [
    { from: shortTap - 0.4, to: shortTap + READ_PROBLEM_S, rate: 1 },
    { from: shortTap + READ_PROBLEM_S, to: usedTap - 0.4, rate: SKIM_SPEED_UP },
    { from: usedTap - 0.4, to: take.duration, rate: 1 },
  ];
  const shown = (t: number) => shownAt(segments, t);
  return planTake(take, voice, fps, {
    segments,
    chat: false,
    voiceCues: [
      { part: 0, at: shown(shortTap) + 0.5 },
      { part: 1, at: shown(backTap) + 0.2 },
    ],
    callouts: [
      { text: "Short payment spotted", at: shown(shortTap) + 0.7 },
      { text: "Old receipt spotted", at: shown(usedTap) + 0.7 },
    ],
  });
}

const BROWSE_SPEED_UP = 2.4;
const PAGE_LOAD_KEEP_S = 0.15;

/** Scene 8: from the venue's page to a free time with its price, in a few taps. */
export function portalPlan(take: TakeLog, voice: LineTiming, fps: number) {
  const dayTap = tapAfter(take, markAt(take, "pick-day"));
  const timeTap = tapAfter(take, markAt(take, "pick-time"));
  const browse: Segment = { from: 0.3, to: dayTap - 0.5, rate: BROWSE_SPEED_UP };
  // Page loads show nothing new, so they are cut down to a blink.
  const loads = take.actions.flatMap((a) =>
    a.kind === "wait" ? [{ from: a.at + PAGE_LOAD_KEEP_S, to: a.until - PAGE_LOAD_KEEP_S }] : [],
  );
  const segments: Segment[] = [
    ...splitAround(browse, loads),
    ...splitAround({ from: dayTap - 0.5, to: timeTap + 2.2, rate: 1 }, loads),
  ];
  const shown = (t: number) => shownAt(segments, t);
  return planTake(take, voice, fps, {
    segments,
    chat: false,
    voiceCues: [
      { part: 0, at: 0.4 },
      { part: 1, at: shown(dayTap) - 0.3 },
    ],
    callouts: [{ text: "Books in a few taps", at: shown(timeTap) - 0.2 }],
  });
}

/** `segment` with the `gaps` taken out of it. */
function splitAround(segment: Segment, gaps: { from: number; to: number }[]): Segment[] {
  const pieces: Segment[] = [];
  let from = segment.from;
  for (const gap of gaps.filter((g) => g.from >= segment.from && g.to <= segment.to)) {
    pieces.push({ ...segment, from, to: gap.from });
    from = gap.to;
  }
  pieces.push({ ...segment, from });
  return pieces.filter((p) => p.to > p.from);
}

const LOOK_S = 0.5;
// Long enough to read the money total before the screen scrolls back up.
const EARNED_LOOK_S = 1.5;
const SCROLL_SPEED_UP = 1.5;
const SCROLL_UP_SPEED_UP = 3;
const MENU_SPEED_UP = 1.3;

/** Scene 7: the Today page from top to takings, then a walk-in booked from the calendar. */
export function todayPlan(take: TakeLog, voice: LineTiming, fps: number) {
  const scrolls = take.actions.flatMap((a) => (a.kind === "wait" ? [a] : []));
  const scrollEnd = (label: string) => scrolls.find((w) => w.at === markAt(take, label))!.until;
  // The second tap after the scroll up: the menu opens, then Calendar.
  const calendarTap = take.actions.filter(
    (a) => a.kind === "tap" && a.at > markAt(take, "calendar"),
  )[1]!.at;
  const walkIn = markAt(take, "walk-in");
  const slotTap = tapAfter(take, walkIn);
  const bookTap = take.actions.findLast((a) => a.kind === "tap")!.at;
  // Still moments between scrolls are trimmed, so each part lands as the voice names it.
  const segments: Segment[] = [
    { from: 0.2, to: scrollEnd("needs-you") + LOOK_S, rate: 1 },
    { from: markAt(take, "now-next"), to: scrollEnd("now-next"), rate: SCROLL_SPEED_UP },
    { from: scrollEnd("now-next"), to: scrollEnd("now-next") + LOOK_S * 0.7, rate: 1 },
    { from: markAt(take, "earned"), to: scrollEnd("earned"), rate: SCROLL_SPEED_UP },
    { from: scrollEnd("earned"), to: scrollEnd("earned") + EARNED_LOOK_S, rate: 1 },
    { from: markAt(take, "calendar"), to: scrollEnd("calendar"), rate: SCROLL_UP_SPEED_UP },
    { from: scrollEnd("calendar"), to: calendarTap + 0.5, rate: MENU_SPEED_UP },
    { from: walkIn - 0.5, to: bookTap + 1.8, rate: 1 },
  ];
  const shown = (t: number) => shownAt(segments, t);
  return planTake(take, voice, fps, {
    segments,
    chat: false,
    voiceCues: [
      { part: 0, at: 0.4 },
      { part: 1, at: shown(slotTap) - 0.6 },
    ],
    callouts: [{ text: "Walk-in booked in 4 taps", at: shown(bookTap) + 0.4 }],
  });
}
