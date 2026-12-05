// The sounds every recorded take makes: taps, sends, keystrokes and replies popping in.
import type { SoundCue } from "./Sfx";
import { shownAt, type Segment, type TakeLog } from "./timeline";

// Typing is sped up, so only some keystrokes get a click, or it turns into a rattle.
const KEY_GAP_S = 0.075;
// A tap counts as sending a message unless typing starts right after it.
const FOCUS_BEFORE_TYPING_S = 1;

export function keystrokes(count: number, from: number, to: number): SoundCue[] {
  const keys: SoundCue[] = [];
  for (let i = 0; i < count; i++) {
    const at = from + ((to - from) * i) / count;
    if (keys.length && at - keys.at(-1)!.at < KEY_GAP_S) continue;
    const name = (["key1", "key2", "key3"] as const)[(i * 7) % 3]!;
    keys.push({ name, at, volume: 0.08 + ((i * 13) % 5) * 0.01 });
  }
  return keys;
}

const shows = (segments: Segment[], t: number) => segments.some((s) => t >= s.from && t <= s.to);

/**
 * Sounds for what happens in the kept parts of a take. In a chat, a tap that isn't followed by
 * typing sends something; elsewhere (`chat: false`) taps only click.
 */
export function takeSounds(take: TakeLog, segments: Segment[], chat = true): SoundCue[] {
  const kept = (t: number) => shows(segments, t);
  const shown = (t: number) => shownAt(segments, t);
  const taps = take.actions.flatMap((a) => (a.kind === "tap" && kept(a.at) ? [a] : []));
  const types = take.actions.flatMap((a) => (a.kind === "type" && kept(a.at) ? [a] : []));
  const replies = take.actions.flatMap((a) =>
    a.kind === "mark" && a.label === "reply" && kept(a.at) ? [a.at] : [],
  );
  const sends = chat
    ? taps.filter(
        (tap) => !types.some((t) => t.at > tap.at && t.at - tap.at < FOCUS_BEFORE_TYPING_S),
      )
    : [];
  return [
    ...taps.map((tap) => ({ name: "tap" as const, at: shown(tap.at), volume: 0.5 })),
    ...sends.map((tap) => ({ name: "send" as const, at: shown(tap.at) + 0.05, volume: 0.18 })),
    ...types.flatMap((type) => keystrokes(type.text.length, shown(type.at), shown(type.until))),
    ...replies.map((at) => ({ name: "pop" as const, at: shown(at), volume: 0.6 })),
  ];
}
