// Every scene eases in and out the same way, so cuts never jump: it rises in softly and lifts away.
import type { ReactNode } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

export const TRANSITION_S = 0.5;
const RISE_PX = 60;

const ease = Easing.bezier(0.2, 0.8, 0.2, 1);
const easeIn = Easing.bezier(0.5, 0, 0.75, 0);

/** `length` is the scene's length in seconds. */
export function Scene({ length, children }: { length: number; children: ReactNode }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const inn = interpolate(t, [0, TRANSITION_S], [0, 1], {
    extrapolateRight: "clamp",
    easing: ease,
  });
  const out = interpolate(t, [length - TRANSITION_S, length], [0, 1], {
    extrapolateLeft: "clamp",
    easing: easeIn,
  });

  return (
    <AbsoluteFill
      style={{
        opacity: inn * (1 - out),
        transform: `translateY(${(1 - inn) * RISE_PX - out * RISE_PX}px) scale(${1 - (1 - inn) * 0.04 + out * 0.03})`,
        filter: inn < 1 || out > 0 ? `blur(${(1 - inn + out) * 8}px)` : undefined,
      }}
    >
      {children}
    </AbsoluteFill>
  );
}
