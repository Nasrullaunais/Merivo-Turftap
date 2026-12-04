import { useId } from "react";

import {
  BALL,
  BRAND_LOOKS,
  type BrandLook,
  LOCKUP,
  MARK_VIEWBOX,
  TRAIL,
  TRAIL_FADE,
  WORDMARK_BOX,
  WORDMARK_SIZE,
  WORDMARK_TAP,
  WORDMARK_TURF,
} from "./brand/brandShape";

type BrandProps = { size?: number; look?: BrandLook };

/** The TurfTap mark: a ball drops, bounces and flies off, and its trail is a tick. */
export function BrandMark({ size = 32, look = "light" }: BrandProps) {
  const fadeId = useId();
  const colours = BRAND_LOOKS[look];
  return (
    <svg aria-hidden viewBox={MARK_VIEWBOX} width={size} height={size} className="shrink-0">
      <linearGradient id={fadeId} gradientUnits="userSpaceOnUse" {...TRAIL_FADE}>
        <stop stopColor={colours.trailFrom} />
        <stop offset={1} stopColor={colours.trailTo} />
      </linearGradient>
      <path d={TRAIL} fill={`url(#${fadeId})`} />
      <circle cx={BALL.x} cy={BALL.y} r={BALL.r} fill={colours.ball} />
    </svg>
  );
}

/** The mark beside the "turftap" wordmark; "turf" takes the text colour around it. */
export function BrandLogo({ size = 32, look = "light", label }: BrandProps & { label?: string }) {
  const wordHeight = size * LOCKUP.wordHeight;
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="inline-flex shrink-0 items-center"
      style={{ gap: size * LOCKUP.gap }}
    >
      <BrandMark size={size} look={look} />
      <svg
        aria-hidden
        viewBox={WORDMARK_BOX}
        height={wordHeight}
        width={(wordHeight * WORDMARK_SIZE.width) / WORDMARK_SIZE.height}
      >
        <path d={WORDMARK_TURF} fill="currentColor" />
        <path d={WORDMARK_TAP} fill={BRAND_LOOKS[look].ball} />
      </svg>
    </span>
  );
}
