// A short label that pops up beside the phone at a key moment, like a sticker.
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

import { FONT } from "./font";
import { COLORS } from "./theme";

const OUT_S = 0.35;
const MAX_WIDTH = 330;

export interface CalloutProps {
  text: string;
  /** Seconds into the scene when it pops up, and when it goes. */
  at: number;
  until: number;
  x: number;
  y: number;
  tilt?: number;
}

export function Callout({ text, at, until, x, y, tilt = -3 }: CalloutProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t < at || t > until + OUT_S) return null;

  const pop = spring({ frame: (t - at) * fps, fps, config: { damping: 11, stiffness: 170 } });
  const tick = spring({
    frame: (t - at - 0.2) * fps,
    fps,
    config: { damping: 200 },
    durationInFrames: Math.round(0.35 * fps),
  });
  const out = interpolate(t, [until, until + OUT_S], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        display: "flex",
        alignItems: "center",
        gap: 16,
        maxWidth: MAX_WIDTH,
        padding: "18px 26px 18px 18px",
        borderRadius: 30,
        background: COLORS.white,
        boxShadow: "0 18px 40px rgba(0,0,0,0.35)",
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: 38,
        lineHeight: 1.12,
        color: COLORS.night,
        transformOrigin: "left center",
        transform: `translateY(${out * -16}px) scale(${pop * (1 - out * 0.1)}) rotate(${tilt * pop}deg)`,
        opacity: 1 - out,
      }}
    >
      <svg width={52} height={52} viewBox="0 0 52 52" style={{ flexShrink: 0 }}>
        <circle cx={26} cy={26} r={26} fill={COLORS.teal} />
        <path
          d="M15 27l7 7 15-16"
          fill="none"
          stroke={COLORS.lime}
          strokeWidth={5.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - tick}
        />
      </svg>
      {text}
    </div>
  );
}
