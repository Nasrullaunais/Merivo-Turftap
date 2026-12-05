// Plays a voice line part by part, each starting at its own moment on screen, with captions to match.
import { Audio } from "@remotion/media";
import { Sequence, staticFile, useVideoConfig } from "remotion";

import { partFile } from "../voice/files";
import type { LineTiming, Phrase } from "../voice/lines";
import { Captions } from "./Captions";

/** Start speaking part `part` at `at` seconds into the scene. */
export interface Cue {
  part: number;
  at: number;
}

// Parts never run into each other: each waits at least this breath after the one before.
const BREATH_S = 0.35;

/** When each part plays, and every phrase moved to match, as one timeline. */
export function placeVoice(timing: LineTiming, cues: Cue[]) {
  const clips: { at: number; length: number }[] = [];
  const phrases: Phrase[] = [];
  timing.parts.forEach((part, i) => {
    const previous = clips.at(-1);
    const free = previous ? previous.at + previous.length + BREATH_S : 0;
    const at = Math.max(cues.find((c) => c.part === i)?.at ?? 0, free);
    clips.push({ at, length: part.duration });
    phrases.push(...part.phrases.map((p) => ({ ...p, start: p.start + at, end: p.end + at })));
  });
  const last = clips.at(-1)!;
  return { clips, duration: last.at + last.length, phrases };
}

interface Props {
  id: string;
  timing: LineTiming;
  cues: Cue[];
  highlight?: string[];
  captionSize?: number;
  /** Skips the captions of the first phrases, when the screen already says them. */
  skipCaptions?: number;
}

export function VoiceOver({ id, timing, cues, highlight, captionSize, skipCaptions = 0 }: Props) {
  const { fps } = useVideoConfig();
  const placed = placeVoice(timing, cues);
  return (
    <>
      {placed.clips.map((clip, i) => (
        <Sequence
          key={i}
          from={Math.round(clip.at * fps)}
          durationInFrames={Math.ceil(clip.length * fps)}
          layout="none"
        >
          <Audio src={staticFile(partFile(id, i))} />
        </Sequence>
      ))}
      <Captions
        timing={{ duration: placed.duration, phrases: placed.phrases.slice(skipCaptions) }}
        highlight={highlight}
        size={captionSize}
      />
    </>
  );
}
