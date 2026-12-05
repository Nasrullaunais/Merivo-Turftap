// The last scene: three promises tick in as they are spoken, then their ticks fly up and merge into
// the ball, which drops in and draws the logo.
import {
  AbsoluteFill,
  Easing,
  interpolate,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import type { LineTiming } from "../voice/lines";
import { FONT } from "./font";
import { dropStart, LogoReveal, TIMES } from "./LogoReveal";
import { logoSounds, Sfx, type SoundCue } from "./Sfx";
import { COLORS } from "./theme";
import { placeVoice, VoiceOver, type Cue } from "./VoiceOver";

const PROMISES = ["Fewer calls.", "No lost receipts.", "Every slot paid."];
const VOICE_AT_S = 0.3;
const LEAVE_AFTER_S = 0.45;
const LINE_STAGGER_S = 0.08;
const FLY_S = 0.6;
const LOGO_SIZE = 190;
const LOGO_AT = { x: 540 - LOGO_SIZE / 2, y: 470 };
const LINE = { height: 96, gap: 28, left: 223, middle: 720 };
const TICK_SIZE = 64;
const SIGN_OFF_GAP_S = 0.6;
const END_HOLD_S = 2.2;

function closingPlan(voice: LineTiming) {
  const promises = placeVoice(voice, [{ part: 0, at: VOICE_AT_S }]).phrases;
  const promiseAt = PROMISES.map((_, i) => promises[i]!.start);
  const leaveAt = promises[PROMISES.length - 1]!.end + LEAVE_AFTER_S;
  // The last tick lands on the ball's starting spot just as the logo begins.
  const logoAt = leaveAt + (PROMISES.length - 1) * LINE_STAGGER_S + FLY_S;
  const voiceCues: Cue[] = [
    { part: 0, at: VOICE_AT_S },
    { part: 1, at: logoAt + TIMES.wordAt - 0.15 },
  ];
  const voiceEnd = placeVoice(voice, voiceCues).duration;
  const sounds: SoundCue[] = [
    ...promiseAt.map((at) => ({ name: "tick" as const, at: at + 0.15, volume: 0.45 })),
    { name: "whoosh", at: leaveAt - 0.1, volume: 0.1 },
    { name: "pop", at: logoAt - 0.05, volume: 0.3 },
    ...logoSounds(logoAt),
  ];
  return { promiseAt, leaveAt, logoAt, voiceCues, voiceEnd, sounds, length: voiceEnd + END_HOLD_S };
}

export const closingLength = (voice: LineTiming) => closingPlan(voice).length;

export function ClosingCard({ voice, contact }: { voice: LineTiming; contact: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const plan = closingPlan(voice);
  const signOff = spring({
    frame: (t - plan.voiceEnd + SIGN_OFF_GAP_S) * fps,
    fps,
    config: { damping: 200 },
  });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontFamily: FONT }}>
      {PROMISES.map((text, i) => (
        <PromiseLine
          key={text}
          text={text}
          top={lineTop(i)}
          at={plan.promiseAt[i]!}
          leaveAt={plan.leaveAt + i * LINE_STAGGER_S}
        />
      ))}
      {PROMISES.map((text, i) => (
        <FlyingTick
          key={text}
          from={{ x: LINE.left + TICK_SIZE / 2, y: lineTop(i) + LINE.height / 2 }}
          flyAt={plan.leaveAt + i * LINE_STAGGER_S}
          until={plan.logoAt}
          swing={i}
        />
      ))}
      <Sequence from={Math.round(plan.logoAt * fps)} layout="none">
        <div
          style={{
            position: "absolute",
            top: LOGO_AT.y,
            left: LOGO_AT.x,
          }}
        >
          <LogoReveal size={LOGO_SIZE} ballArrives />
        </div>
      </Sequence>
      <div style={{ position: "absolute", top: 760, width: 860, left: 110 }}>
        <VoiceOver
          id="close"
          timing={voice}
          cues={plan.voiceCues}
          skipCaptions={PROMISES.length + 1}
          captionSize={54}
        />
      </div>
      <div
        style={{
          position: "absolute",
          top: 960,
          textAlign: "center",
          opacity: signOff,
          transform: `translateY(${(1 - signOff) * 20}px)`,
          color: COLORS.mint,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontSize: 48,
            fontWeight: 700,
            letterSpacing: "0.02em",
            color: COLORS.white,
          }}
        >
          <PhoneIcon />
          {contact}
        </div>
        <div style={{ fontSize: 30, fontWeight: 500, marginTop: 14, letterSpacing: "0.04em" }}>
          by Merivo
        </div>
      </div>
      <Sfx cues={plan.sounds} />
    </AbsoluteFill>
  );
}

function PhoneIcon() {
  return (
    <svg width={40} height={40} viewBox="0 0 24 24" fill={COLORS.lime}>
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" />
    </svg>
  );
}

const lineTop = (i: number) =>
  LINE.middle -
  (PROMISES.length * LINE.height + (PROMISES.length - 1) * LINE.gap) / 2 +
  i * (LINE.height + LINE.gap);

function PromiseLine({
  text,
  top,
  at,
  leaveAt,
}: {
  text: string;
  top: number;
  at: number;
  leaveAt: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const show = spring({ frame: (t - at) * fps, fps, config: { damping: 14, stiffness: 160 } });
  const tick = interpolate(t, [at + 0.15, at + 0.45], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const leave = interpolate(t, [leaveAt, leaveAt + 0.45], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  return (
    <div
      style={{
        position: "absolute",
        left: LINE.left,
        top,
        height: LINE.height,
        display: "flex",
        alignItems: "center",
        gap: 26,
        fontSize: 76,
        fontWeight: 800,
        letterSpacing: "-0.02em",
        color: COLORS.white,
        opacity: Math.min(1, show),
        transform: `translateX(${(1 - show) * -40}px)`,
      }}
    >
      <svg
        width={TICK_SIZE}
        height={TICK_SIZE}
        viewBox="0 0 64 64"
        style={{ visibility: t >= leaveAt ? "hidden" : "visible" }}
      >
        <circle
          cx={32}
          cy={32}
          r={30}
          fill="none"
          stroke={COLORS.lime}
          strokeWidth={4}
          opacity={0.35}
        />
        <path
          d="M19 33l9 9 18-20"
          fill="none"
          stroke={COLORS.lime}
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - tick}
        />
      </svg>
      <span
        style={{
          display: "inline-block",
          opacity: 1 - leave,
          transform: `translateY(${leave * -50}px)`,
          filter: leave > 0 ? `blur(${leave * 8}px)` : undefined,
        }}
      >
        {text}
      </span>
    </div>
  );
}

/** A promise's tick leaving its line, arcing up and swelling into the ball the logo drops. */
function FlyingTick({
  from,
  flyAt,
  until,
  swing,
}: {
  from: { x: number; y: number };
  flyAt: number;
  until: number;
  swing: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t < flyAt || t >= until) return null;

  const ball = dropStart(LOGO_SIZE);
  const to = { x: LOGO_AT.x + ball.x, y: LOGO_AT.y + ball.y };
  const k = interpolate(t, [flyAt, flyAt + FLY_S], [0, 1], {
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  // Each tick bends out to the left by a different amount, so the three don't fly as one.
  const bend = { x: from.x - 150 - swing * 40, y: (from.y + to.y) / 2 + 60 };
  const x = (1 - k) ** 2 * from.x + 2 * k * (1 - k) * bend.x + k ** 2 * to.x;
  const y = (1 - k) ** 2 * from.y + 2 * k * (1 - k) * bend.y + k ** 2 * to.y;
  const r = interpolate(k, [0, 1], [TICK_SIZE / 2 - 2, ball.r]);
  const glow = Math.sin(Math.PI * k) * 18;

  return (
    <svg
      width={TICK_SIZE * 2}
      height={TICK_SIZE * 2}
      viewBox="-64 -64 128 128"
      style={{
        position: "absolute",
        left: x - TICK_SIZE,
        top: y - TICK_SIZE,
        overflow: "visible",
        filter: glow > 0.5 ? `drop-shadow(0 0 ${glow}px ${COLORS.lime})` : undefined,
      }}
    >
      <circle
        r={r}
        fill={COLORS.lime}
        fillOpacity={k}
        stroke={COLORS.lime}
        strokeWidth={4}
        strokeOpacity={0.35 + 0.65 * k}
      />
      <path
        d="M-13 1l9 9 18-20"
        fill="none"
        stroke={COLORS.lime}
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={Math.max(0, 1 - k * 2)}
      />
    </svg>
  );
}
