// The logo drawing itself the way it was designed: the ball drops in, bounces, and its trail becomes
// the tick; then "turftap" slides out from behind it.
import { useMemo } from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

import {
  BALL,
  BOUNCE,
  BOUNCE_LINE,
  BRAND_LOOKS,
  LOCKUP,
  MARK_BOX,
  MARK_VIEWBOX,
  TRAIL,
  TRAIL_FADE,
  WORDMARK_BOX,
  WORDMARK_SIZE,
  WORDMARK_TAP,
  WORDMARK_TURF,
} from "@turftap/ui/brand/brandShape";
import { bouncePath } from "@turftap/ui/brand/splash";

import { COLORS } from "./theme";

export const TIMES = { drop: 0.5, bounce: 0.85, wordAt: 1.55 };
const DROP_FROM = 70;
const START_SCALE = 0.55;
const SQUASH = { span: 7, widen: 0.3, flatten: 0.25 };
const RING_S = 0.6;
// The camera starts close on the ball and pulls back once it lands, as the word arrives.
const ZOOM_IN = 2.3;
const PULL_BACK_S = 0.8;

const look = BRAND_LOOKS.dark;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const travel = Easing.bezier(0.45, 0, 0.25, 1);

/** `size` is the mark's height in pixels once the camera has pulled back; the whole lockup is
 * then about 3.6 times as wide. */
export function LogoReveal({
  size,
  delay = 0,
  ballArrives = false,
}: {
  size: number;
  delay?: number;
  /** The ball is already there when the reveal starts, rather than fading in. */
  ballArrives?: boolean;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const path = useMemo(() => bouncePath(), []);
  const t = frame / fps - delay;
  const landAt = TIMES.drop + TIMES.bounce;
  const zoom = interpolate(t, [landAt, landAt + PULL_BACK_S], [ZOOM_IN, 1], {
    ...clamp,
    easing: Easing.bezier(0.6, 0, 0.2, 1),
  });
  const mark = size * zoom;

  const ball = ballAt(t, path);
  const drawn = Math.min(1, ball.distance / path.trailEnd);
  const landed = t - landAt;
  const pop =
    landed > 0
      ? spring({
          frame: landed * fps,
          fps,
          config: { damping: 9, stiffness: 260 },
          from: 1.18,
          to: 1,
        })
      : 1;
  const ring = interpolate(landed, [0, RING_S], [0, 1], clamp);

  const word = spring({
    frame: (t - TIMES.wordAt) * fps,
    fps,
    config: { damping: 200 },
    durationInFrames: Math.round(0.8 * fps),
  });
  const wordHeight = mark * LOCKUP.wordHeight;
  const wordWidth = (wordHeight * WORDMARK_SIZE.width) / WORDMARK_SIZE.height;
  const gap = mark * LOCKUP.gap;
  const edge = (size - mark) / 2;
  // Alone, the mark sits in the middle; as the word arrives, both slide so the pair is centred.
  const shift = ((gap + wordWidth) / 2) * word;

  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        transform: `translateX(${-shift}px)`,
      }}
    >
      <svg
        viewBox={MARK_VIEWBOX}
        width={mark}
        height={mark}
        style={{ position: "absolute", left: edge, top: edge, overflow: "visible" }}
      >
        <defs>
          <linearGradient id="trail-fade" gradientUnits="userSpaceOnUse" {...TRAIL_FADE}>
            <stop stopColor={look.trailFrom} />
            <stop offset="1" stopColor={look.trailTo} />
          </linearGradient>
          <mask id="trail-mask">
            <path
              d={BOUNCE_LINE}
              pathLength={1}
              fill="none"
              stroke="#fff"
              strokeWidth={12}
              strokeLinejoin="round"
              strokeDasharray="1 1"
              strokeDashoffset={-1 - drawn}
            />
          </mask>
        </defs>
        <path d={TRAIL} fill="url(#trail-fade)" mask="url(#trail-mask)" />
        {ring > 0 && ring < 1 && (
          <circle
            cx={BALL.x}
            cy={BALL.y}
            r={BALL.r * (1 + ring * 1.4)}
            fill="none"
            stroke={look.ball}
            strokeWidth={1.4 * (1 - ring)}
            opacity={1 - ring}
          />
        )}
        <circle
          cx={ball.x}
          cy={ball.y}
          r={BALL.r}
          fill={look.ball}
          opacity={ballArrives ? (t >= 0 ? 1 : 0) : interpolate(t, [0, 0.12], [0, 1], clamp)}
          style={{
            transformBox: "fill-box",
            transformOrigin: "center",
            transform: `scale(${ball.sx * pop}, ${ball.sy * pop})`,
          }}
        />
      </svg>
      <svg
        viewBox={WORDMARK_BOX}
        height={wordHeight}
        width={wordWidth}
        style={{
          position: "absolute",
          left: edge + mark + gap,
          top: (size - wordHeight) / 2,
          opacity: word,
          clipPath: `inset(-10% ${(1 - word) * 100}% -10% 0)`,
          transform: `translateX(${-gap * 1.5 * (1 - word)}px)`,
        }}
      >
        <path d={WORDMARK_TURF} fill={COLORS.white} />
        <path d={WORDMARK_TAP} fill={look.ball} />
      </svg>
    </div>
  );
}

/** When, from the start of the reveal, the ball hits the low point and lands home, for the sound. */
export function logoMoments() {
  const path = bouncePath();
  let low = 0;
  while (low < 1 && path.full * travel(low) < path.lowest) low += 0.005;
  return {
    low: TIMES.drop + low * TIMES.bounce,
    land: TIMES.drop + TIMES.bounce,
    word: TIMES.wordAt,
  };
}

/** Where a point of the mark sits while the camera is close, from the top-left of a reveal of
 * this `size`. */
function closeUp(size: number, point: { x: number; y: number }) {
  const mark = size * ZOOM_IN;
  const edge = (size - mark) / 2;
  const [left, top] = MARK_VIEWBOX.split(" ").map(Number);
  return {
    x: edge + ((point.x - left!) / MARK_BOX) * mark,
    y: edge + ((point.y - top!) / MARK_BOX) * mark,
  };
}

/** Where the ball hits the low point. */
export const impactPoint = (size: number) => closeUp(size, BOUNCE.low);

/** Where the ball starts its drop, and its radius there, in pixels. */
export function dropStart(size: number) {
  return {
    ...closeUp(size, { x: BOUNCE.start.x, y: BOUNCE.start.y - DROP_FROM }),
    r: (BALL.r / MARK_BOX) * size * ZOOM_IN * START_SCALE,
  };
}

/** Falling straight down onto the start of the bounce, then along it, fastest at the low point. */
function ballAt(t: number, path: ReturnType<typeof bouncePath>) {
  const { start } = BOUNCE;
  if (t < TIMES.drop) {
    const fall = Math.max(0, t / TIMES.drop) ** 2;
    return {
      x: start.x,
      y: start.y - DROP_FROM * (1 - fall),
      sx: START_SCALE,
      sy: START_SCALE,
      distance: 0,
    };
  }
  const distance = path.full * travel(Math.min(1, (t - TIMES.drop) / TIMES.bounce));
  const at = path.at(distance);
  const s = START_SCALE + (1 - START_SCALE) * (distance / path.full);
  const fromLow = Math.abs(distance - path.lowest) / SQUASH.span;
  const squash = fromLow < 1 ? (1 + Math.cos(Math.PI * fromLow)) / 2 : 0;
  return {
    ...at,
    sx: s * (1 + SQUASH.widen * squash),
    sy: s * (1 - SQUASH.flatten * squash),
    distance,
  };
}
