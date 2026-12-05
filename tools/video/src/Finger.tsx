// A pointing-hand icon that glides in, presses each tap, and fades away when there's nothing to press.
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

import { COLORS } from "./theme";

export interface Press {
  /** When the hand touches the screen, in seconds of the finished video. */
  at: number;
  x: number;
  y: number;
}

const APPROACH_S = 0.55;
const LIFT_S = 0.5;
const LINGER_S = 1.6;
const PRESS_S = 0.16;
// Where the hand comes from and goes to, relative to the spot it presses.
const AWAY = { x: 45, y: 80 };
// The hand is gone by this share of its trip, so it never drifts past the phone's edge.
const FADE_SHARE = 0.5;
const ARC = 14;

const ease = Easing.inOut(Easing.cubic);
const clamp01 = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** `unit` turns screen points into pixels; `origin` is where the screen's top-left sits. */
export function Finger({
  presses,
  unit,
  origin,
}: {
  presses: Press[];
  unit: number;
  origin: { x: number; y: number };
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pose = poseAt(presses, frame / fps);
  if (!pose) return null;

  const { x, y, press, ripple, opacity } = pose;
  return (
    <div
      style={{
        position: "absolute",
        left: (origin.x + x) * unit,
        top: (origin.y + y) * unit,
        pointerEvents: "none",
      }}
    >
      {ripple !== undefined && (
        <div
          style={{
            position: "absolute",
            width: 40 * unit,
            height: 40 * unit,
            left: -20 * unit,
            top: -20 * unit,
            borderRadius: "50%",
            border: `${2.5 * unit}px solid ${COLORS.teal}`,
            transform: `scale(${1 + ripple * 1.6})`,
            opacity: 0.75 * (1 - ripple),
          }}
        />
      )}
      <HandIcon unit={unit} press={press} opacity={opacity} />
    </div>
  );
}

interface Pose {
  x: number;
  y: number;
  press: number;
  opacity: number;
  ripple?: number;
}

function poseAt(presses: Press[], t: number): Pose | null {
  for (let i = 0; i < presses.length; i++) {
    const p = presses[i]!;
    const prev = presses[i - 1];
    const next = presses[i + 1];
    const fromPrev = prev && p.at - prev.at < LINGER_S;
    const toNext = next && next.at - p.at < LINGER_S;
    const start = p.at - APPROACH_S;
    const end = toNext ? next.at - APPROACH_S : p.at + PRESS_S + LIFT_S;
    if (t < start || t > end) continue;

    const ripple = t >= p.at && t <= p.at + 0.6 ? (t - p.at) / 0.6 : undefined;
    if (t < p.at) {
      const from = fromPrev ? prev : { x: p.x + AWAY.x, y: p.y + AWAY.y };
      const k = ease(interpolate(t, [start, p.at], [0, 1], clamp01));
      const bend = Math.sin(Math.PI * k) * ARC;
      return {
        x: lerp(from.x, p.x, k) + bend,
        y: lerp(from.y, p.y, k),
        press: interpolate(t, [p.at - 0.08, p.at], [0, 1], clamp01),
        opacity: fromPrev ? 1 : Math.min(k / FADE_SHARE, 1),
      };
    }
    const press = interpolate(t, [p.at, p.at + PRESS_S], [1, 0], clamp01);
    if (toNext || t < p.at + PRESS_S) return { x: p.x, y: p.y, press, ripple, opacity: 1 };
    const k = ease(interpolate(t, [p.at + PRESS_S, end], [0, 1], clamp01));
    return {
      x: lerp(p.x, p.x + AWAY.x, k),
      y: lerp(p.y, p.y + AWAY.y, k),
      press: 0,
      ripple,
      opacity: Math.max(0, 1 - k / FADE_SHARE),
    };
  }
  return null;
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

const HAND_SIZE = 70;
const GRID = 24;
const TIP = { x: 9, y: 3 };
const HAND =
  "M7.5 15V4a1.5 1.5 0 0 1 3 0v6a1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0v4c0 3.5-2.3 6-5.5 6h-2.2c-1.9 0-3.1-.7-4.2-1.8l-3.7-3.7a1.4 1.4 0 0 1 2-2L7.5 16Z";
const KNUCKLES = "M10.5 10v3M13.5 11v2.5M16.5 12v2";

/** The tutorial-style pointing hand, with the fingertip at (0, 0). */
function HandIcon({ unit, press, opacity }: { unit: number; press: number; opacity: number }) {
  const size = HAND_SIZE * unit;
  const k = HAND_SIZE / GRID;
  const lift = 1 - press;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${GRID} ${GRID}`}
      style={{
        position: "absolute",
        left: -TIP.x * k * unit,
        top: -TIP.y * k * unit,
        opacity,
        transformOrigin: `${TIP.x * k * unit}px ${TIP.y * k * unit}px`,
        transform: `scale(${1 - press * 0.1})`,
        filter: `drop-shadow(${2 * unit}px ${(3 + 5 * lift) * unit}px ${(4 + 5 * lift) * unit}px rgba(0,0,0,0.3))`,
      }}
    >
      <path
        d={HAND}
        fill={COLORS.white}
        stroke={COLORS.night}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      <path
        d={KNUCKLES}
        stroke={COLORS.night}
        strokeWidth={0.9}
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
