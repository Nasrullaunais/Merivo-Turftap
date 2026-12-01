import { useId } from "react";

import type { RelicKind } from "./relicLook";

/** One sports thing, drawn with light from the top left so a field of them reads as one scene. */
export function Relic({ kind, className }: { kind: RelicKind; className?: string }) {
  const id = useId().replaceAll(":", "");
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={className}>
      {DRAWINGS[kind](id)}
    </svg>
  );
}

const shine = (cx: number, cy: number, opacity: number) => (
  <ellipse
    cx={cx}
    cy={cy}
    rx="11"
    ry="6"
    fill="#fff"
    opacity={opacity}
    transform={`rotate(-32 ${cx} ${cy})`}
  />
);

const DRAWINGS: Record<RelicKind, (id: string) => React.ReactNode> = {
  football: (id) => (
    <>
      <defs>
        <radialGradient id={`${id}b`} cx=".36" cy=".3" r=".8">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".55" stopColor="#E9EEF9" />
          <stop offset="1" stopColor="#9DAACB" />
        </radialGradient>
        <radialGradient id={`${id}s`} cx=".36" cy=".3" r=".85">
          <stop offset=".5" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#061647" stopOpacity=".45" />
        </radialGradient>
        <clipPath id={`${id}c`}>
          <circle cx="50" cy="50" r="44" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="44" fill={`url(#${id}b)`} />
      <g clipPath={`url(#${id}c)`} fill="#0B1B45">
        <path d="M50 35l14 10-5 16H41l-5-16z" />
        <path d="M50 6l9 7-2 10H43l-2-10z" />
        <path d="M86 32l2 12-8 6-9-4 1-11z" />
        <path d="M78 80l-11 4-6-8 5-9 11 1z" />
        <path d="M22 80l11 4 6-8-5-9-11 1z" />
        <path d="M14 32l-2 12 8 6 9-4-1-11z" />
      </g>
      <path
        clipPath={`url(#${id}c)`}
        d="M50 35V23M64 45l7-1M59 61l7 7M41 61l-7 7M36 45l-7-1"
        stroke="#0B1B45"
        strokeWidth="1.6"
        opacity=".8"
      />
      <circle cx="50" cy="50" r="44" fill={`url(#${id}s)`} />
      {shine(36, 27, 0.7)}
    </>
  ),
  cricketBall: (id) => (
    <>
      <defs>
        <radialGradient id={`${id}b`} cx=".35" cy=".3" r=".85">
          <stop offset="0" stopColor="#F0475A" />
          <stop offset=".5" stopColor="#C4122F" />
          <stop offset="1" stopColor="#5E0716" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="40" fill={`url(#${id}b)`} />
      <g fill="none" stroke="#F7E6D4" opacity=".9">
        <path d="M30 16c16 14 24 40 10 70" strokeWidth="2" />
        <path d="M36 13c16 14 24 42 10 73" strokeWidth="2" />
        <path
          d="M30 16c16 14 24 40 10 70"
          strokeWidth="5"
          strokeDasharray="1 3.2"
          transform="translate(-3 1)"
        />
        <path
          d="M36 13c16 14 24 42 10 73"
          strokeWidth="5"
          strokeDasharray="1 3.2"
          transform="translate(3 -1)"
        />
      </g>
      {shine(34, 30, 0.35)}
    </>
  ),
  paddle: (id) => (
    <>
      <defs>
        <radialGradient id={`${id}r`} cx=".35" cy=".3" r=".9">
          <stop offset="0" stopColor="#FF5A5A" />
          <stop offset="1" stopColor="#A3121E" />
        </radialGradient>
        <linearGradient id={`${id}w`} x1="0" x2="1">
          <stop offset="0" stopColor="#E7B57A" />
          <stop offset=".5" stopColor="#C98B4F" />
          <stop offset="1" stopColor="#8E5A2B" />
        </linearGradient>
      </defs>
      <g transform="rotate(-28 50 50)">
        <rect x="43" y="58" width="14" height="36" rx="6" fill={`url(#${id}w)`} />
        <ellipse cx="50" cy="36" rx="30" ry="32" fill="#E7B57A" />
        <ellipse cx="50" cy="35" rx="28" ry="30" fill={`url(#${id}r)`} />
        {shine(40, 22, 0.28)}
      </g>
    </>
  ),
  pingPong: (id) => (
    <>
      <defs>
        <radialGradient id={`${id}b`} cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#FFE3B8" />
          <stop offset=".5" stopColor="#FF9A3C" />
          <stop offset="1" stopColor="#C25A0C" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="34" fill={`url(#${id}b)`} />
      {shine(40, 36, 0.6)}
    </>
  ),
  eightBall: (id) => (
    <>
      <defs>
        <radialGradient id={`${id}b`} cx=".35" cy=".3" r=".85">
          <stop offset="0" stopColor="#4A5677" />
          <stop offset=".45" stopColor="#151B2E" />
          <stop offset="1" stopColor="#03050B" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="40" fill={`url(#${id}b)`} />
      <circle cx="44" cy="42" r="15" fill="#F6F7FB" />
      <g fill="none" stroke="#111" strokeWidth="2.6">
        <circle cx="44" cy="37.6" r="3.6" />
        <circle cx="44" cy="45.6" r="4.4" />
      </g>
      {shine(33, 26, 0.35)}
    </>
  ),
  nineBall: (id) => (
    <>
      <defs>
        <radialGradient id={`${id}w`} cx=".35" cy=".3" r=".85">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".6" stopColor="#E6E9F2" />
          <stop offset="1" stopColor="#8E98B5" />
        </radialGradient>
        <radialGradient id={`${id}y`} cx=".35" cy=".3" r=".85">
          <stop offset="0" stopColor="#FFE873" />
          <stop offset=".6" stopColor="#F5C518" />
          <stop offset="1" stopColor="#9C7300" />
        </radialGradient>
        <clipPath id={`${id}c`}>
          <circle cx="50" cy="50" r="40" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="40" fill={`url(#${id}w)`} />
      <rect
        y="32"
        width="100"
        height="36"
        fill={`url(#${id}y)`}
        clipPath={`url(#${id}c)`}
        transform="rotate(-20 50 50)"
      />
      <circle cx="46" cy="47" r="11" fill="#F6F7FB" />
      <circle cx="46" cy="44.5" r="3.6" fill="none" stroke="#111" strokeWidth="2.4" />
      <path d="M49.6 44.5c0 5-1.4 8-4.8 8.4" fill="none" stroke="#111" strokeWidth="2.4" />
      {shine(33, 26, 0.55)}
    </>
  ),
  kettlebell: (id) => (
    <>
      <defs>
        <radialGradient id={`${id}b`} cx=".35" cy=".35" r=".85">
          <stop offset="0" stopColor="#5A6A93" />
          <stop offset=".5" stopColor="#1D2540" />
          <stop offset="1" stopColor="#070B18" />
        </radialGradient>
      </defs>
      <path
        d="M30 46V30a20 18 0 0 1 40 0v16"
        fill="none"
        stroke="#2A3352"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M28 44V28a20 18 0 0 1 40 0"
        fill="none"
        stroke="#56658E"
        strokeWidth="3"
        strokeLinecap="round"
        opacity=".6"
      />
      <ellipse cx="50" cy="64" rx="32" ry="30" fill={`url(#${id}b)`} />
      <rect x="38" y="84" width="24" height="8" rx="3" fill="#070B18" />
      <rect x="38" y="57" width="24" height="14" rx="4" fill="#E3FF3C" />
      <text
        x="50"
        y="68.5"
        textAnchor="middle"
        fontFamily="var(--font-display)"
        fontWeight="900"
        fontSize="13"
        fill="#0A2470"
      >
        16
      </text>
      {shine(38, 50, 0.25)}
    </>
  ),
  stopwatch: (id) => (
    <>
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F2F5FC" />
          <stop offset=".5" stopColor="#B9C4DE" />
          <stop offset="1" stopColor="#6C7AA0" />
        </linearGradient>
      </defs>
      <rect x="44" y="6" width="12" height="10" rx="3" fill={`url(#${id}m)`} />
      <rect x="40" y="2" width="20" height="7" rx="3" fill="#E3FF3C" />
      <rect
        x="70"
        y="16"
        width="9"
        height="8"
        rx="2"
        fill={`url(#${id}m)`}
        transform="rotate(40 74 20)"
      />
      <circle cx="50" cy="56" r="38" fill={`url(#${id}m)`} />
      <circle cx="50" cy="56" r="31" fill="#fff" />
      <path
        d="M50 56 A22 22 0 0 1 72 56"
        stroke="#E3FF3C"
        strokeWidth="7"
        fill="none"
        transform="rotate(-90 50 56)"
      />
      <path
        d="M50 28v5M78 56h-5M50 84v-5M22 56h5"
        stroke="#0A2470"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M50 56V34" stroke="#0B1B45" strokeWidth="3" strokeLinecap="round" />
      <path d="M50 56l16 10" stroke="#1F66F2" strokeWidth="3" strokeLinecap="round" />
      <circle cx="50" cy="56" r="3.5" fill="#0B1B45" />
    </>
  ),
  cone: (id) => (
    <>
      <defs>
        <linearGradient id={`${id}c`} x1="0" x2="1">
          <stop offset="0" stopColor="#F4FF8A" />
          <stop offset=".55" stopColor="#E3FF3C" />
          <stop offset="1" stopColor="#9FB80F" />
        </linearGradient>
      </defs>
      <path d="M40 12h20l20 70H20z" fill={`url(#${id}c)`} />
      <path d="M33 36h34l4 14H29z" fill="#fff" opacity=".9" />
      <rect x="10" y="80" width="80" height="10" rx="4" fill="#B8CF1F" />
    </>
  ),
};
