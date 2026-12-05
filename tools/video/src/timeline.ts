// Turns a recorded take into the parts worth showing: waits shortened, typing sped up.
import type { Action } from "../capture/recorder";

export interface TakeLog {
  fps: number;
  viewport: { width: number; height: number };
  duration: number;
  /** Seconds since 1970 of the first frame, to line up takes recorded side by side. */
  startedAt?: number;
  /** What the page's clock showed at the first frame, when it was set to another time. */
  clockAt?: number;
  actions: Action[];
}

/** A stretch of the recording, in seconds, played at `rate`. */
export interface Segment {
  from: number;
  to: number;
  rate: number;
}

const KEEP_AFTER_SEND_S = 0.7;
const KEEP_BEFORE_REPLY_S = 1.0;
export const READING_TIME_S = 2.2;
const TYPING_SPEED_UP = 2.6;
const SHORTEST_CUT_S = 0.3;

const CUT = 0;

/** `readingS` is how long each new reply stays on screen before the next cut. */
export function segmentsOf(take: TakeLog, readingS = READING_TIME_S): Segment[] {
  const ranges: Segment[] = [];
  const replies = take.actions.filter((a) => a.kind === "mark" && a.label === "reply");
  for (const action of take.actions) {
    if (action.kind === "type") {
      ranges.push({ from: action.at, to: action.until, rate: TYPING_SPEED_UP });
    }
    if (action.kind === "wait") {
      const reply = replies.find((r) => r.at >= action.at && r.at <= action.until);
      const replyAt = reply?.at ?? action.until;
      ranges.push({
        from: action.at + KEEP_AFTER_SEND_S,
        to: replyAt - KEEP_BEFORE_REPLY_S,
        rate: CUT,
      });
      ranges.push({ from: replyAt + readingS, to: action.until, rate: CUT });
    }
  }
  const real = ranges.filter((r) => r.to - r.from > (r.rate === CUT ? SHORTEST_CUT_S : 0));

  const edges = [...new Set([0, take.duration, ...real.flatMap((r) => [r.from, r.to])])]
    .filter((t) => t >= 0 && t <= take.duration)
    .sort((a, b) => a - b);
  const segments: Segment[] = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const from = edges[i]!;
    const to = edges[i + 1]!;
    const covering = real.filter((r) => r.from <= from && r.to >= to);
    const rate = covering.some((r) => r.rate === CUT) ? CUT : (covering[0]?.rate ?? 1);
    if (rate === CUT) continue;
    const last = segments.at(-1);
    if (last && last.to === from && last.rate === rate) last.to = to;
    else segments.push({ from, to, rate });
  }
  return segments;
}

export const lengthOf = (s: Segment) => (s.to - s.from) / s.rate;

/** Plays the given stretches of the recording at their own rate, splitting segments around them. */
export function speedUp(segments: Segment[], stretches: Segment[]): Segment[] {
  return segments.flatMap((s) => {
    const edges = [s.from, s.to, ...stretches.flatMap((f) => [f.from, f.to])]
      .filter((t) => t >= s.from && t <= s.to)
      .sort((a, b) => a - b);
    return edges.slice(1).flatMap((to, i) => {
      const from = edges[i]!;
      if (to - from < 0.001) return [];
      const fast = stretches.find((f) => f.from <= from && f.to >= to);
      return [{ from, to, rate: fast?.rate ?? s.rate }];
    });
  });
}

/** Where a moment of the recording lands in the shortened video, in seconds. */
export function shownAt(segments: Segment[], t: number): number {
  let shown = 0;
  for (const s of segments) {
    if (t < s.from) return shown;
    if (t <= s.to) return shown + (t - s.from) / s.rate;
    shown += lengthOf(s);
  }
  return shown;
}

export const shownLength = (segments: Segment[]) =>
  segments.reduce((sum, s) => sum + lengthOf(s), 0);
