// The owner's unanswered messages, piled up around the logo. The ball's landing blows them out to
// the edges, and when the voice says "handled for you" each one flips over, settled.
import type { ReactNode } from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

import { ChatIcon, MESSAGES } from "./messages";
import { COLORS } from "./theme";

const CARD = { width: 430, height: 100 };
const UI_FONT = "Inter, system-ui, sans-serif";
// Where each card rests after the blast, by its centre in video pixels, kept clear of the logo
// and the captions.
const SPOTS = [
  { x: 270, y: 190, turn: -6 },
  { x: 810, y: 320, turn: 5 },
  { x: 290, y: 440, turn: 3 },
  { x: 300, y: 1110, turn: 4 },
  { x: 790, y: 1250, turn: -5 },
];
// Before the blast the cards crowd in this close to the middle, tilted further.
const PILED = { pull: 0.4, turn: 2.4 };
const ENTER_STAGGER_S = 0.06;
const WAVE_PX_PER_S = 1800;
const WAVE_S = 0.7;
const FLIP_STAGGER_S = 0.09;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Times are in seconds of the scene; `centre` is where the ball lands, in video pixels. */
export function MessageBurst({
  impactAt,
  handledAt,
  centre,
}: {
  impactAt: number;
  handledAt: number;
  centre: { x: number; y: number };
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const wave = interpolate(t, [impactAt, impactAt + WAVE_S], [0, 1], clamp);

  return (
    <>
      {wave > 0 && wave < 1 && (
        <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          <circle
            cx={centre.x}
            cy={centre.y}
            r={wave * WAVE_PX_PER_S * WAVE_S}
            fill="none"
            stroke={COLORS.lime}
            strokeWidth={10 * (1 - wave)}
            opacity={0.6 * (1 - wave)}
          />
        </svg>
      )}
      {MESSAGES.map((message, i) => {
        const spot = SPOTS[i]!;
        const piled = {
          x: centre.x + (spot.x - centre.x) * PILED.pull,
          y: centre.y + (spot.y - centre.y) * PILED.pull,
        };
        const hitAt = impactAt + Math.hypot(piled.x - centre.x, piled.y - centre.y) / WAVE_PX_PER_S;
        const enter = spring({
          frame: (t - i * ENTER_STAGGER_S) * fps,
          fps,
          config: { damping: 13, stiffness: 160 },
        });
        const blown = spring({
          frame: (t - hitAt) * fps,
          fps,
          config: { damping: 13, stiffness: 110 },
        });
        const flip = spring({
          frame: (t - handledAt - i * FLIP_STAGGER_S) * fps,
          fps,
          config: { damping: 16, stiffness: 120 },
        });
        // Until the blast, the pile trembles like a phone that won't stop buzzing.
        const shiver = (1 - blown) * Math.sin(t * 38 + i * 2) * 3;
        const drift = Math.sin(t * 1.4 + i * 1.7) * 7 * blown;
        const x = piled.x + (spot.x - piled.x) * blown + shiver;
        const y = piled.y + (spot.y - piled.y) * blown + drift;
        const turn = spot.turn * (PILED.turn + (1 - PILED.turn) * blown);
        return (
          <div
            key={message.from}
            style={{
              position: "absolute",
              left: x - CARD.width / 2,
              top: y - CARD.height / 2,
              width: CARD.width,
              height: CARD.height,
              opacity: Math.min(1, enter),
              transform: `rotate(${turn}deg) scale(${0.6 + 0.4 * enter})`,
            }}
          >
            <Face angle={flip * 180}>
              <Unanswered from={message.from} text={message.text} />
            </Face>
            <Face angle={flip * 180 - 180}>
              <Handled from={message.from} text={message.handled} glow={flip} />
            </Face>
          </div>
        );
      })}
    </>
  );
}

/** One side of a card turning over; it hides once turned away. */
function Face({ angle, children }: { angle: number; children: ReactNode }) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transform: `perspective(900px) rotateY(${angle}deg)`,
        backfaceVisibility: "hidden",
        visibility: Math.abs(angle) > 90 ? "hidden" : "visible",
      }}
    >
      {children}
    </div>
  );
}

function Card({
  icon,
  from,
  text,
  textColor,
  ring,
}: {
  icon: ReactNode;
  from: string;
  text: string;
  textColor: string;
  ring?: string;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        padding: "0 22px",
        borderRadius: 26,
        background: "rgba(240,244,248,0.96)",
        boxShadow: `0 18px 40px rgba(0,0,0,0.35)${ring ? `, 0 0 0 4px ${ring}` : ""}`,
        display: "flex",
        alignItems: "center",
        gap: 18,
        fontFamily: UI_FONT,
        color: "#111",
      }}
    >
      {icon}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 24, fontWeight: 700 }}>{from}</div>
        <div
          style={{
            fontSize: 23,
            color: textColor,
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

function Unanswered({ from, text }: { from: string; text: string }) {
  return <Card icon={<ChatIcon size={56} />} from={from} text={text} textColor="#374151" />;
}

function Handled({ from, text, glow }: { from: string; text: string; glow: number }) {
  return (
    <Card
      icon={<Tick size={56} />}
      from={from}
      text={text}
      textColor={COLORS.teal}
      ring={`rgba(198,242,60,${0.9 * glow})`}
    />
  );
}

function Tick({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      <circle cx="20" cy="20" r="20" fill={COLORS.teal} />
      <path
        d="M11.5 20.5l6 6 11-12"
        fill="none"
        stroke={COLORS.lime}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
