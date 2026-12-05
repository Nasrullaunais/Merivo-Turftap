// A recorded take on one phone, with its voice line, captions, callouts and sounds.
import type { ReactNode } from "react";
import { AbsoluteFill } from "remotion";

import type { LineTiming } from "../voice/lines";
import { Callout } from "./Callout";
import { framesOf, PhoneTake } from "./PhoneTake";
import { Sfx, type SoundCue } from "./Sfx";
import { takeSounds } from "./takeSounds";
import { COLORS } from "./theme";
import { type Segment, type TakeLog } from "./timeline";
import { placeVoice, VoiceOver, type Cue } from "./VoiceOver";

export const PHONE_WIDTH = 560;
const CALLOUT_S = 2.6;
const ROOM_LEAD_S = 0.35;
const CALLOUT_SPOT = { x: 44, y: 560 };
const CAPTION_AREA = 330;
const END_AFTER_VOICE_S = 0.8;
// Captions sit above everything, phones included, so a moving phone never covers them.
const CAPTION_LAYER = 10;

export interface TakePlan {
  segments: Segment[];
  voiceCues: Cue[];
  callouts: { text: string; at: number }[];
  sounds: SoundCue[];
  holdS: number;
  length: number;
}

/** Works out the scene's sounds and length from the parts of the take it shows. */
export function planTake(
  take: TakeLog,
  voice: LineTiming,
  fps: number,
  parts: {
    segments: Segment[];
    voiceCues: Cue[];
    callouts?: { text: string; at: number }[];
    chat?: boolean;
  },
): TakePlan {
  const callouts = parts.callouts ?? [];
  const sounds: SoundCue[] = [
    ...takeSounds(take, parts.segments, parts.chat),
    ...callouts.map((c) => ({ name: "tick" as const, at: c.at + 0.2, volume: 0.45 })),
  ];
  const recorded = parts.segments.reduce((sum, s) => sum + framesOf(s, fps), 0) / fps;
  const voiceEnd = placeVoice(voice, parts.voiceCues).duration;
  const holdS = Math.max(0, voiceEnd + END_AFTER_VOICE_S - recorded);
  return { ...parts, callouts, sounds, holdS, length: recorded + holdS };
}

/** Darkens the bottom of the frame so the captions read well over any screen. */
export function CaptionShade() {
  return (
    <div
      style={{
        position: "absolute",
        inset: "auto 0 0 0",
        height: CAPTION_AREA + 120,
        zIndex: CAPTION_LAYER,
        background: `linear-gradient(to top, ${COLORS.night} 30%, rgba(13,43,41,0.85) 60%, transparent)`,
      }}
    />
  );
}

export function CaptionSpot({ children }: { children: ReactNode }) {
  return (
    <div style={{ position: "absolute", bottom: 90, left: 90, width: 900, zIndex: CAPTION_LAYER }}>
      {children}
    </div>
  );
}

export function TakeScene({
  take,
  name,
  voiceId,
  voice,
  plan,
  highlight,
}: {
  take: TakeLog;
  name: string;
  voiceId: string;
  voice: LineTiming;
  plan: TakePlan;
  highlight?: string[];
}) {
  return (
    <AbsoluteFill>
      <PhoneTake
        take={take}
        name={name}
        width={PHONE_WIDTH}
        segments={plan.segments}
        holdS={plan.holdS}
        room={plan.callouts.map((c) => ({ from: c.at - ROOM_LEAD_S, to: c.at + CALLOUT_S }))}
      />
      {plan.callouts.map((c) => (
        <Callout key={c.text} text={c.text} at={c.at} until={c.at + CALLOUT_S} {...CALLOUT_SPOT} />
      ))}
      <CaptionShade />
      <CaptionSpot>
        <VoiceOver id={voiceId} timing={voice} cues={plan.voiceCues} highlight={highlight} />
      </CaptionSpot>
      <Sfx cues={plan.sounds} />
    </AbsoluteFill>
  );
}
