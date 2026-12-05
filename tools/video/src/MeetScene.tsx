// Scene 2: the owner's messages pile up, the logo lands among them and blows them away, and each one
// turns over, handled, as the voice says so.
import { AbsoluteFill } from "remotion";

import type { LineTiming } from "../voice/lines";
import { impactPoint, logoMoments, LogoReveal, TIMES } from "./LogoReveal";
import { MessageBurst } from "./MessageBurst";
import { logoSounds, Sfx } from "./Sfx";
import { VoiceOver } from "./VoiceOver";

const LOGO_SIZE = 210;
const LOGO_AT = { x: 540 - LOGO_SIZE / 2, y: 520 };
const LOGO_DELAY_S = 0.5;
const VOICE_AT_S = LOGO_DELAY_S + TIMES.wordAt - 0.1;
const HOLD_AFTER_S = 1.0;

export const meetLength = (voice: LineTiming) =>
  VOICE_AT_S + voice.parts[0]!.duration + HOLD_AFTER_S;

export function MeetScene({ voice }: { voice: LineTiming }) {
  const impactAt = LOGO_DELAY_S + logoMoments().low;
  const impact = impactPoint(LOGO_SIZE);
  const handled = voice.parts[0]!.phrases.find((p) => p.text.startsWith("handled"))!;
  const handledAt = VOICE_AT_S + handled.start;
  return (
    <AbsoluteFill>
      <MessageBurst
        impactAt={impactAt}
        handledAt={handledAt}
        centre={{ x: LOGO_AT.x + impact.x, y: LOGO_AT.y + impact.y }}
      />
      <div style={{ position: "absolute", top: LOGO_AT.y, left: LOGO_AT.x }}>
        <LogoReveal size={LOGO_SIZE} delay={LOGO_DELAY_S} />
      </div>
      <div style={{ position: "absolute", top: 830, left: 110, width: 860 }}>
        <VoiceOver
          id="meet"
          timing={voice}
          cues={[{ part: 0, at: VOICE_AT_S }]}
          skipCaptions={1}
          highlight={["WhatsApp"]}
        />
      </div>
      <Sfx cues={[...logoSounds(LOGO_DELAY_S), { name: "tick", at: handledAt, volume: 0.3 }]} />
    </AbsoluteFill>
  );
}
