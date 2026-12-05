// The brand's dark green behind every scene: a faint futsal court drifting slowly, and two soft glows.
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

import { COLORS } from "./theme";

const COURT = { width: 1400, height: 2200, line: 4 };
const DRIFT_PX_PER_S = 6;
const TURN_DEG_PER_S = 0.25;

export function Backdrop() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const glow = (period: number, phase: number) => Math.sin((t / period) * Math.PI * 2 + phase);

  return (
    <AbsoluteFill
      style={{ background: `radial-gradient(120% 80% at 50% 0%, #14463f 0%, ${COLORS.night} 62%)` }}
    >
      <Glow
        color={COLORS.mint}
        x={30 + glow(17, 0) * 8}
        y={22 + glow(13, 1) * 6}
        size={900}
        opacity={0.16}
      />
      <Glow
        color={COLORS.lime}
        x={78 + glow(19, 2) * 6}
        y={84 + glow(15, 3) * 5}
        size={760}
        opacity={0.1}
      />
      <svg
        width={COURT.width}
        height={COURT.height}
        viewBox={`0 0 ${COURT.width} ${COURT.height}`}
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          transform: `translate(-50%, -50%) translateY(${-t * DRIFT_PX_PER_S}px) rotate(${-14 + t * TURN_DEG_PER_S}deg)`,
          opacity: 0.07,
        }}
        fill="none"
        stroke={COLORS.mint}
        strokeWidth={COURT.line}
      >
        <Court />
      </svg>
    </AbsoluteFill>
  );
}

function Court() {
  const { width: w, height: h } = COURT;
  const margin = 60;
  const box = { width: 520, depth: 300 };
  return (
    <>
      <rect x={margin} y={margin} width={w - margin * 2} height={h - margin * 2} rx={8} />
      <line x1={margin} y1={h / 2} x2={w - margin} y2={h / 2} />
      <circle cx={w / 2} cy={h / 2} r={180} />
      <circle cx={w / 2} cy={h / 2} r={8} fill={COLORS.mint} />
      <path
        d={`M${(w - box.width) / 2} ${margin}v${box.depth}a${box.width / 2} 120 0 0 0 ${box.width} 0v${-box.depth}`}
      />
      <path
        d={`M${(w - box.width) / 2} ${h - margin}v${-box.depth}a${box.width / 2} 120 0 0 1 ${box.width} 0v${box.depth}`}
      />
    </>
  );
}

function Glow({
  color,
  x,
  y,
  size,
  opacity,
}: {
  color: string;
  x: number;
  y: number;
  size: number;
  opacity: number;
}) {
  return (
    <div
      style={{
        position: "absolute",
        left: `${x}%`,
        top: `${y}%`,
        width: size,
        height: size,
        transform: "translate(-50%, -50%)",
        borderRadius: "50%",
        background: `radial-gradient(circle, ${color} 0%, transparent 65%)`,
        opacity,
      }}
    />
  );
}
