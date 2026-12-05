// Scene 1: a phone at 11:04 pm that won't stop buzzing, then the messy desk it lives on.
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import type { LineTiming } from "../voice/lines";
import { HAND_FONT } from "./font";
import { ChatIcon, MESSAGES } from "./messages";
import { Sfx, type SoundCue } from "./Sfx";
import { CaptionShade, CaptionSpot } from "./TakeScene";
import { placeVoice, VoiceOver, type Cue } from "./VoiceOver";

const SCREEN = { width: 390, height: 844 };
const PHONE_WIDTH = 600;
const BEZEL = 10;
const CARD = { height: 76, gap: 9, top: 292 };
const SHAKE_S = 0.4;
const UNREAD_TOTAL = 23;
const END_AFTER_VOICE_S = 1.0;
// The phone keeps buzzing on the desk after the camera pulls back.
const DESK_BUZZES = [2.4, 4.3];
const DESK_DRIFT = 0.04;
const UI_FONT = "Inter, system-ui, sans-serif";

/** When everything happens, worked out from the voice so pictures and words line up. */
function problemPlan(voice: LineTiming) {
  const voiceCues: Cue[] = [
    { part: 0, at: 0.7 },
    { part: 1, at: 0.7 + voice.parts[0]!.duration + 0.45 },
    { part: 2, at: 0.7 + voice.parts[0]!.duration + voice.parts[1]!.duration + 1.0 },
  ];
  const placed = placeVoice(voice, voiceCues);
  const [, second, third] = placed.clips;
  const askMoney = placed.phrases.find((p) => p.text.startsWith("Did you"))!.start;
  const notebookLine = placed.phrases.find((p) => p.text.includes("notebook"))!.start;
  const arrivals = [0.35, 1.5, 2.5, second!.at + 0.05, askMoney - 0.1];
  const pullAt = third!.at - 0.5;
  const sounds: SoundCue[] = [
    ...arrivals.flatMap((at) => [
      { name: "buzz" as const, at, volume: 0.2 },
      { name: "notify" as const, at, volume: 0.22 },
    ]),
    { name: "whoosh", at: pullAt - 0.1, volume: 0.08 },
    { name: "thud", at: pullAt + 0.75, volume: 0.6 },
    ...DESK_BUZZES.flatMap((after) => [
      { name: "buzz" as const, at: pullAt + after, volume: 0.25 },
      { name: "notify" as const, at: pullAt + after, volume: 0.16 },
    ]),
  ];
  return {
    voiceCues,
    arrivals,
    climbFrom: arrivals.at(-1)! + 0.35,
    pullAt,
    strikeAt: notebookLine,
    sounds,
    length: placed.duration + END_AFTER_VOICE_S,
  };
}

export const problemLength = (voice: LineTiming) => problemPlan(voice).length;

export function ProblemScene({ voice }: { voice: LineTiming }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const plan = problemPlan(voice);
  const pull = spring({
    frame: (t - plan.pullAt) * fps,
    fps,
    config: { damping: 20, stiffness: 60 },
  });
  const unit = PHONE_WIDTH / SCREEN.width;
  const shake = plan.arrivals
    .concat(DESK_BUZZES.map((after) => plan.pullAt + after))
    .reduce((sum, at) => sum + shakeAt(t - at), 0);

  const drift = interpolate(t, [plan.pullAt, plan.length], [0, DESK_DRIFT], {
    extrapolateLeft: "clamp",
  });
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${1 + drift})` }}>
        <Desk show={pull} />
        <Notebook landAt={plan.pullAt + 0.15} strikeAt={plan.strikeAt} />
        <div
          style={{
            position: "absolute",
            left: 540 - (PHONE_WIDTH / 2 + BEZEL),
            top: 60,
            transformOrigin: "50% 30%",
            transform: `translate(${pull * 250 + shake}px, ${pull * 160}px) scale(${1 - pull * 0.5}) rotate(${pull * 9}deg)`,
            filter: `drop-shadow(0 ${30 - pull * 14}px ${50 - pull * 20}px rgba(0,0,0,0.55))`,
          }}
        >
          <LockScreen unit={unit} t={t} arrivals={plan.arrivals} climbFrom={plan.climbFrom} />
        </div>
      </AbsoluteFill>
      <CaptionShade />
      <CaptionSpot>
        <VoiceOver id="problem" timing={voice} cues={plan.voiceCues} highlight={["notebook"]} />
      </CaptionSpot>
      <Sfx cues={plan.sounds} />
    </AbsoluteFill>
  );
}

/** A short side-to-side rattle, as a phone vibrating on a table. */
function shakeAt(since: number) {
  if (since < 0 || since > SHAKE_S) return 0;
  return Math.sin(since * Math.PI * 2 * 28) * 7 * (1 - since / SHAKE_S);
}

function LockScreen({
  unit,
  t,
  arrivals,
  climbFrom,
}: {
  unit: number;
  t: number;
  arrivals: number[];
  climbFrom: number;
}) {
  const { fps } = useVideoConfig();
  const arrived = arrivals.filter((at) => t >= at).length;
  const unread = Math.round(
    interpolate(t, [climbFrom, climbFrom + 2.2], [MESSAGES.length, UNREAD_TOTAL], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.quad),
    }),
  );
  const badge = spring({ frame: (t - climbFrom + 0.2) * fps, fps, config: { damping: 14 } });

  return (
    <div
      style={{
        width: (SCREEN.width + BEZEL * 2) * unit,
        height: (SCREEN.height + BEZEL * 2) * unit,
        padding: BEZEL * unit,
        borderRadius: 52 * unit,
        background: "#0a0f0f",
        boxShadow: `inset 0 0 0 ${1.5 * unit}px rgba(255,255,255,0.16)`,
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          position: "relative",
          width: SCREEN.width * unit,
          height: SCREEN.height * unit,
          borderRadius: 42 * unit,
          overflow: "hidden",
          fontFamily: UI_FONT,
          color: "white",
          background:
            "radial-gradient(90% 60% at 20% 10%, #24476b 0%, transparent 70%), radial-gradient(80% 50% at 90% 80%, #3a2a5c 0%, transparent 70%), linear-gradient(170deg, #142238, #070d18)",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 14 * unit,
            left: "50%",
            width: 110 * unit,
            height: 32 * unit,
            borderRadius: 16 * unit,
            background: "#000",
            transform: "translateX(-50%)",
          }}
        />
        <div style={{ position: "absolute", top: 96 * unit, width: "100%", textAlign: "center" }}>
          <div style={{ fontSize: 19 * unit, fontWeight: 600, opacity: 0.85 }}>
            Friday 4 December
          </div>
          <div
            style={{
              fontSize: 96 * unit,
              fontWeight: 700,
              letterSpacing: "-0.03em",
              lineHeight: 1.05,
            }}
          >
            11:04
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            top: (CARD.top - 40) * unit,
            left: "50%",
            transform: `translateX(-50%) scale(${badge})`,
            opacity: Math.min(1, badge),
            padding: `${5 * unit}px ${14 * unit}px`,
            borderRadius: 999,
            background: "rgba(255,255,255,0.2)",
            fontSize: 15 * unit,
            fontWeight: 600,
            whiteSpace: "nowrap",
          }}
        >
          {unread} unread messages
        </div>
        {MESSAGES.slice(0, arrived).map((message, i) => {
          const since = t - arrivals[i]!;
          const enter = spring({
            frame: since * fps,
            fps,
            config: { damping: 16, stiffness: 140 },
          });
          // Newest on top: each later message pushes this one down a row.
          const below = arrivals.slice(i + 1).reduce((sum, at) => {
            const push = spring({
              frame: (t - at) * fps,
              fps,
              config: { damping: 18, stiffness: 120 },
            });
            return sum + push;
          }, 0);
          return (
            <Notification
              key={message.from}
              unit={unit}
              from={message.from}
              text={message.text}
              y={CARD.top + below * (CARD.height + CARD.gap)}
              enter={enter}
            />
          );
        })}
        <div
          style={{
            position: "absolute",
            bottom: 8 * unit,
            left: "50%",
            width: 134 * unit,
            height: 5 * unit,
            borderRadius: 3 * unit,
            background: "rgba(255,255,255,0.8)",
            transform: "translateX(-50%)",
          }}
        />
      </div>
    </div>
  );
}

function Notification(props: {
  unit: number;
  from: string;
  text: string;
  y: number;
  enter: number;
}) {
  const { unit, from, text, y, enter } = props;
  return (
    <div
      style={{
        position: "absolute",
        left: 14 * unit,
        top: y * unit,
        width: (SCREEN.width - 28) * unit,
        height: CARD.height * unit,
        boxSizing: "border-box",
        padding: `${12 * unit}px ${14 * unit}px`,
        borderRadius: 22 * unit,
        background: "rgba(236,240,245,0.9)",
        color: "#111",
        display: "flex",
        gap: 12 * unit,
        alignItems: "center",
        opacity: Math.min(1, enter),
        transform: `translateY(${(1 - enter) * -30 * unit}px) scale(${0.92 + 0.08 * enter})`,
      }}
    >
      <ChatIcon size={40 * unit} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 16 * unit,
            fontWeight: 700,
          }}
        >
          <span>{from}</span>
          <span style={{ fontWeight: 500, color: "#6b7280", fontSize: 14 * unit }}>now</span>
        </div>
        <div
          style={{
            fontSize: 16 * unit,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {text}
        </div>
      </div>
    </div>
  );
}

/** A dark wooden desk under a warm lamp, faded in as the camera pulls back. */
function Desk({ show }: { show: number }) {
  return (
    <AbsoluteFill
      style={{
        opacity: Math.min(1, show * 1.2),
        background:
          "radial-gradient(60% 45% at 25% 20%, rgba(255,196,120,0.28), transparent 70%), repeating-linear-gradient(94deg, rgba(0,0,0,0.08) 0 2px, transparent 2px 140px), linear-gradient(160deg, #4a3322, #2b1d13 70%, #1d130c)",
      }}
    >
      <div style={{ position: "absolute", right: 110, top: 150, opacity: show }}>
        <div
          style={{
            position: "absolute",
            left: 170,
            top: 78,
            width: 74,
            height: 56,
            borderRadius: 28,
            border: "16px solid #e6e0d6",
            boxSizing: "border-box",
          }}
        />
        <div
          style={{
            width: 210,
            height: 210,
            borderRadius: "50%",
            background:
              "radial-gradient(circle at 45% 42%, #8a5a36 0 18%, #5e3a20 40%, #4a2c17 58%, #f1ece4 61% 80%, #d6cfc4 84%)",
            boxShadow: "0 30px 50px rgba(0,0,0,0.45)",
          }}
        />
      </div>
    </AbsoluteFill>
  );
}

const NOTES = [
  { text: "SAT 5 DEC", heading: true },
  { text: "6pm  Court A - Kasun?" },
  { text: "7pm  Ruwan", strike: true },
  { text: "8pm  Ruwan?? or Nimali" },
  { text: "Nimali paid? check!!" },
  { text: "8pm  Dilan", strike: true },
  { text: "receipts → whatsapp??" },
];

function Notebook({ landAt, strikeAt }: { landAt: number; strikeAt: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const land = spring({ frame: (t - landAt) * fps, fps, config: { damping: 15, stiffness: 90 } });
  if (t < landAt) return null;
  const strikes = NOTES.filter((n) => n.strike);

  return (
    <div
      style={{
        position: "absolute",
        left: 70,
        top: 250,
        width: 480,
        height: 640,
        borderRadius: 14,
        background:
          "repeating-linear-gradient(to bottom, transparent 0 63px, rgba(60,110,200,0.28) 63px 65px), #fbf8f1",
        boxShadow: "0 30px 60px rgba(0,0,0,0.5)",
        transform: `translate(${(1 - land) * -520}px, ${(1 - land) * 160}px) rotate(${-7 + (1 - land) * -18}deg)`,
        padding: "70px 40px 0 70px",
        boxSizing: "border-box",
        fontFamily: HAND_FONT,
        color: "#1e3a8a",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 52,
          top: 0,
          bottom: 0,
          width: 2,
          background: "rgba(220,60,60,0.45)",
        }}
      />
      {NOTES.map((note, i) => {
        const strikeIndex = strikes.indexOf(note);
        const struck = interpolate(
          t,
          [strikeAt + strikeIndex * 0.35, strikeAt + strikeIndex * 0.35 + 0.3],
          [0, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          },
        );
        return (
          <div
            key={i}
            style={{
              position: "relative",
              height: 65,
              fontSize: note.heading ? 46 : 42,
              fontWeight: note.heading ? 700 : 500,
              transform: `rotate(${((i * 37) % 5) - 2}deg)`,
              whiteSpace: "nowrap",
            }}
          >
            {note.text}
            {note.strike && (
              <div
                style={{
                  position: "absolute",
                  left: -6,
                  top: 22,
                  height: 4,
                  width: `${struck * 105}%`,
                  background: "#b91c1c",
                  borderRadius: 2,
                  transform: "rotate(-2deg)",
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
