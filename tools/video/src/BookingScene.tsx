// Scene 3: the recorded WhatsApp booking, with the voice, captions, callouts and sounds at its key moments.
import { AbsoluteFill } from "remotion";

import type { LineTiming } from "../voice/lines";
import { Callout } from "./Callout";
import { framesOf, PhoneTake } from "./PhoneTake";
import { Sfx, type SoundCue } from "./Sfx";
import { CaptionShade, CaptionSpot } from "./TakeScene";
import { takeSounds } from "./takeSounds";
import { segmentsOf, shownAt, type TakeLog } from "./timeline";
import { placeVoice, VoiceOver, type Cue } from "./VoiceOver";

const PHONE_WIDTH = 560;
const READING_S = 3.4;
const CALLOUT_S = 2.6;
const ROOM_LEAD_S = 0.35;
const CALLOUT_SPOT = { x: 44, y: 560 };
const END_AFTER_VOICE_S = 0.8;

/** Every timing in the scene, worked out once so the scene and its length agree. */
export function bookingPlan(take: TakeLog, voice: LineTiming, fps: number) {
  const segments = segmentsOf(take, READING_S);
  const shown = (t: number) => shownAt(segments, t);
  const marks = (label: string) =>
    take.actions.flatMap((a) => (a.kind === "mark" && a.label === label ? [shown(a.at)] : []));
  const taps = take.actions.flatMap((a) => (a.kind === "tap" ? [a] : []));
  const [firstReply = 0, secondReply = 0] = marks("reply");
  const yesTap = shown(taps[2]?.at ?? 0);

  const callouts = [
    { text: "Your real free times", at: firstReply + 0.4 },
    { text: "Booked only after “Yes”", at: yesTap + 0.1 },
  ];
  const voiceCues: Cue[] = [
    { part: 0, at: 0.6 },
    { part: 1, at: firstReply - 1.4 },
    { part: 2, at: yesTap - 1.0 },
    { part: 3, at: secondReply - 0.2 },
  ];

  const sounds: SoundCue[] = [
    ...takeSounds(take, segments),
    ...callouts.map((c) => ({ name: "tick" as const, at: c.at + 0.2, volume: 0.45 })),
  ];

  const recorded = segments.reduce((sum, s) => sum + framesOf(s, fps), 0) / fps;
  const voiceEnd = placeVoice(voice, voiceCues).duration;
  const holdS = Math.max(0, voiceEnd + END_AFTER_VOICE_S - recorded);
  return { callouts, voiceCues, sounds, holdS, length: recorded + holdS };
}

export function BookingScene({
  take,
  voice,
  fps,
}: {
  take: TakeLog;
  voice: LineTiming;
  fps: number;
}) {
  const plan = bookingPlan(take, voice, fps);
  return (
    <AbsoluteFill>
      <PhoneTake
        take={take}
        name="whatsapp-booking"
        width={PHONE_WIDTH}
        readingS={READING_S}
        holdS={plan.holdS}
        room={plan.callouts.map((c) => ({ from: c.at - ROOM_LEAD_S, to: c.at + CALLOUT_S }))}
      />
      {plan.callouts.map((c) => (
        <Callout key={c.text} text={c.text} at={c.at} until={c.at + CALLOUT_S} {...CALLOUT_SPOT} />
      ))}
      <CaptionShade />
      <CaptionSpot>
        <VoiceOver
          id="booking"
          timing={voice}
          cues={plan.voiceCues}
          highlight={["real", "yes", "booked"]}
        />
      </CaptionSpot>
      <Sfx cues={plan.sounds} />
    </AbsoluteFill>
  );
}
