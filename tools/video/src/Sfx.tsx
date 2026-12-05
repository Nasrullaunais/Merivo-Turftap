// Sound effects, placed in seconds. The files come from sfx/make.ts.
import { Audio } from "@remotion/media";
import { Sequence, staticFile, useVideoConfig } from "remotion";

import { logoMoments } from "./LogoReveal";

export type SfxName =
  | "tap"
  | "key1"
  | "key2"
  | "key3"
  | "send"
  | "pop"
  | "whoosh"
  | "fall"
  | "bounce"
  | "chime"
  | "tick"
  | "buzz"
  | "notify"
  | "thud";

export interface SoundCue {
  name: SfxName;
  at: number;
  volume?: number;
}

export function Sfx({ cues }: { cues: SoundCue[] }) {
  const { fps } = useVideoConfig();
  return (
    <>
      {cues
        .filter((c) => c.at >= 0)
        .map((c, i) => (
          <Sequence key={i} from={Math.round(c.at * fps)} layout="none">
            <Audio src={staticFile(`sfx/${c.name}.wav`)} volume={c.volume ?? 1} />
          </Sequence>
        ))}
    </>
  );
}

/** The logo's own sounds: the ball falling in, thumping down, flying off, and chiming home. */
export function logoSounds(delay: number): SoundCue[] {
  const m = logoMoments();
  return [
    { name: "fall", at: delay, volume: 0.1 },
    { name: "bounce", at: delay + m.low - 0.02, volume: 0.8 },
    { name: "whoosh", at: delay + m.low, volume: 0.1 },
    { name: "chime", at: delay + m.land - 0.02, volume: 0.45 },
  ];
}
