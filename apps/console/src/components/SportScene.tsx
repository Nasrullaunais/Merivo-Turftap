import type { CSSProperties } from "react";

import { HUE_CLASS } from "./look";

const DRAW_STAGGER_MS = 110;
const TURF_DELAY_MS = 450;
const BALL_DELAY_MS = 1050;
const PLAYERS_DELAY_MS = 1250;
const PLAYER_STAGGER_MS = 90;
const TURF_STRIPES = 10;
const PITCH = { x: 330, y: 20, width: 290, height: 520 };
const CENTRE = { x: 475, y: 280 };

/** Players on the pitch, each in a person's own hue as on an `Avatar`. */
const PLAYERS = [
  { x: 418, y: 186, hue: 20 },
  { x: 548, y: 132, hue: 140 },
  { x: 422, y: 392, hue: 235 },
  { x: 540, y: 448, hue: 330 },
];

/** Each line draws itself in turn; `pathLength` lets one dash cover any shape. */
const drawing = (animate: boolean) => (order: number) =>
  animate
    ? {
        pathLength: 1,
        strokeDasharray: 1,
        className: "animate-tt-draw",
        style: { animationDelay: `${order * DRAW_STAGGER_MS}ms` },
      }
    : {};

const around = (x: number, y: number): CSSProperties => ({
  transformOrigin: `${x}px ${y}px`,
  transformBox: "view-box",
});

const landing = (
  animate: boolean,
  delay: number,
  x: number,
  y: number,
  kind = "animate-tt-ball",
) => ({
  className: animate ? kind : "",
  style: { ...around(x, y), animationDelay: `${delay}ms` },
});

type Props = { animate: boolean; className?: string };

/**
 * A venue seen from above, in the line style of Today's court: a futsal pitch in the bookings'
 * teal, a pool table and a table tennis table in the places' indigo, and the gym in orange.
 */
export function SportScene({ animate, className = "" }: Props) {
  const draw = drawing(animate);
  return (
    <svg
      aria-hidden
      viewBox="0 0 640 560"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`overflow-visible ${className}`}
    >
      <g className={`${HUE_CLASS.booking} text-[var(--tt-hue)]`}>
        <g
          className={animate ? "animate-tt-turf" : ""}
          style={{ animationDelay: `${TURF_DELAY_MS}ms` }}
          stroke="none"
        >
          {Array.from({ length: TURF_STRIPES }, (_, index) => (
            <rect
              key={index}
              x={PITCH.x}
              y={PITCH.y + (index * PITCH.height) / TURF_STRIPES}
              width={PITCH.width}
              height={PITCH.height / TURF_STRIPES}
              fill="currentColor"
              opacity={index % 2 === 0 ? 0.08 : 0.035}
            />
          ))}
        </g>
        <rect {...PITCH} rx="10" {...draw(0)} />
        <line x1={PITCH.x} y1={CENTRE.y} x2={PITCH.x + PITCH.width} y2={CENTRE.y} {...draw(1)} />
        <circle cx={CENTRE.x} cy={CENTRE.y} r="50" {...draw(2)} />
        <path d="M389 20 A76 76 0 0 0 465 96 L485 96 A76 76 0 0 0 561 20" {...draw(3)} />
        <path d="M389 540 A76 76 0 0 1 465 464 L485 464 A76 76 0 0 1 561 540" {...draw(3)} />
        <path d="M460 20 v-14 h30 v14" {...draw(4)} />
        <path d="M460 540 v14 h30 v-14" {...draw(4)} />
        <path d="M330 32 A12 12 0 0 0 342 20" {...draw(5)} />
        <path d="M608 20 A12 12 0 0 0 620 32" {...draw(5)} />
        <path d="M342 540 A12 12 0 0 0 330 528" {...draw(5)} />
        <path d="M620 528 A12 12 0 0 0 608 540" {...draw(5)} />
        <circle cx={CENTRE.x} cy="150" r="3" fill="currentColor" stroke="none" />
        <circle cx={CENTRE.x} cy="410" r="3" fill="currentColor" stroke="none" />
        <g {...landing(animate, BALL_DELAY_MS, CENTRE.x, CENTRE.y)}>
          <circle
            cx={CENTRE.x}
            cy={CENTRE.y}
            r="14"
            fill="currentColor"
            stroke="none"
            className="animate-tt-breathe"
            style={around(CENTRE.x, CENTRE.y)}
          />
          <circle cx={CENTRE.x} cy={CENTRE.y} r="9" fill="var(--tt-panel)" />
          <circle cx={CENTRE.x} cy={CENTRE.y} r="3.5" fill="currentColor" stroke="none" />
        </g>
      </g>

      {PLAYERS.map(({ x, y, hue }, index) => (
        <g
          key={hue}
          {...landing(
            animate,
            PLAYERS_DELAY_MS + index * PLAYER_STAGGER_MS,
            x,
            y,
            "animate-tt-pop",
          )}
        >
          <circle cx={x} cy={y} r="15" fill="var(--tt-panel)" stroke="none" />
          <circle
            cx={x}
            cy={y}
            r="11"
            fill={`oklch(0.9 0.07 ${hue})`}
            stroke={`oklch(0.55 0.13 ${hue})`}
            strokeWidth="2.5"
          />
        </g>
      ))}

      <g className={`${HUE_CLASS.place} text-[var(--tt-hue)]`} opacity="0.85">
        <rect x="30" y="30" width="250" height="136" rx="16" {...draw(1)} />
        <rect x="44" y="44" width="222" height="108" rx="4" {...draw(2)} />
        {[
          [44, 44],
          [155, 41],
          [266, 44],
          [44, 152],
          [155, 155],
          [266, 152],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="6" {...draw(3)} />
        ))}
        {[
          [204, 98],
          [214, 92],
          [214, 104],
          [224, 86],
          [224, 98],
          [224, 110],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="5" {...draw(4)} />
        ))}
        <circle cx="92" cy="98" r="5" fill="currentColor" stroke="none" />

        <rect x="40" y="214" width="230" height="128" rx="4" {...draw(2)} />
        <line x1="40" y1="278" x2="270" y2="278" {...draw(3)} />
        <line x1="155" y1="204" x2="155" y2="352" strokeWidth="3.5" {...draw(4)} />
        <circle cx="214" cy="244" r="4.5" fill="currentColor" stroke="none" />
      </g>

      <g className={`${HUE_CLASS.membership} text-[var(--tt-hue)]`} opacity="0.9">
        <line x1="78" y1="414" x2="192" y2="414" strokeWidth="4" {...draw(3)} />
        <rect x="64" y="388" width="14" height="52" rx="4" {...draw(4)} />
        <rect x="192" y="388" width="14" height="52" rx="4" {...draw(4)} />
        <rect x="50" y="398" width="11" height="32" rx="4" {...draw(5)} />
        <rect x="209" y="398" width="11" height="32" rx="4" {...draw(5)} />
        <rect x="44" y="474" width="182" height="40" rx="14" {...draw(4)} />
        <line x1="104" y1="474" x2="104" y2="514" {...draw(5)} />
        <path d="M252 470 a14 14 0 0 1 28 0" {...draw(5)} />
        <circle cx="266" cy="496" r="24" {...draw(4)} />
      </g>
    </svg>
  );
}
