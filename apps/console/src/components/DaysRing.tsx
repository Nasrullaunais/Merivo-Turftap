import type { Membership } from "@turftap/contract/client";
import { daysFrom } from "@turftap/ui";

import m from "../i18n/en/memberships";
import { TONE_CLASS, type Tone } from "./look";
import { MEMBERSHIP_ICONS, MEMBERSHIP_TONES } from "./membershipLook";

// MEM-06 reminds the customer 3 days before the end; the ring turns amber from then on.
const ENDING_SOON_DAYS = 3;
const RING_DELAY_MS = 160;
const CARD_STAGGER_MS = 30;
const MAX_STAGGERED = 11;
const STROKE = 5;

type Props = {
  membership: Pick<Membership, "status" | "startsOn" | "endsOn">;
  today: string | undefined;
  index?: number;
  size?: number;
};

/** A membership as a ring of the days it has left, like a gym's activity ring. */
export function DaysRing({ membership, today, index = 0, size = 64 }: Props) {
  const { status, startsOn, endsOn } = membership;
  const radius = (size - STROKE) / 2;
  const delay = RING_DELAY_MS + Math.min(index, MAX_STAGGERED) * CARD_STAGGER_MS;

  // The end job may not have run yet after the last day; the ring shows it as ended already.
  const shown = status === "ACTIVE" && today !== undefined && today > endsOn ? "ENDED" : status;
  if (shown !== "ACTIVE" || today === undefined) {
    const Icon = MEMBERSHIP_ICONS[shown];
    return (
      <span
        aria-hidden
        className={`relative grid shrink-0 place-items-center ${TONE_CLASS[MEMBERSHIP_TONES[shown]]}`}
        style={{ width: size, height: size }}
      >
        <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="color-mix(in oklab, var(--tt-tone) 8%, transparent)"
            stroke="color-mix(in oklab, var(--tt-tone) 30%, transparent)"
            strokeWidth={STROKE}
            strokeDasharray={shown === "ENDED" ? undefined : "3 5"}
          />
        </svg>
        <Icon size={Math.round(size * 0.36)} className="tt-tone-text" />
      </span>
    );
  }

  const total = daysFrom(startsOn, endsOn) + 1;
  const waiting = daysFrom(today, startsOn);
  const left = daysFrom(today, endsOn);
  const tone: Tone = waiting > 0 ? "off" : left <= ENDING_SOON_DAYS ? "watch" : "good";
  const shownLeft = waiting > 0 ? total : left + 1;
  const big = waiting > 0 ? waiting : left;
  const word = waiting > 0 ? m.ringToStart : left === 0 ? m.ringLastDay : m.ringLeft(left);
  return (
    <span
      role="meter"
      aria-label={m.used}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={waiting > 0 ? 0 : total - left - 1}
      aria-valuetext={waiting > 0 ? m.startsIn(waiting) : m.daysLeft(left)}
      className={`relative grid shrink-0 place-items-center ${TONE_CLASS[tone]}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--tt-field)"
          strokeWidth={STROKE}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--tt-tone)"
          strokeWidth={STROKE}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={`${Math.max(shownLeft / total, 0.02)} 1`}
          className="animate-tt-ring"
          style={{ animationDelay: `${delay}ms` }}
        />
      </svg>
      <span aria-hidden className="grid justify-items-center leading-none">
        {left === 0 && waiting <= 0 ? (
          <span className="text-[11px] font-semibold tt-tone-text">{word}</span>
        ) : (
          <>
            <span
              className={`font-semibold tabular-nums ${tone === "watch" ? "tt-tone-text" : ""}`}
              style={{ fontSize: Math.round(size * 0.3) }}
            >
              {big}
            </span>
            <span className="mt-0.5 text-[10px] text-muted">{word}</span>
          </>
        )}
      </span>
    </span>
  );
}
