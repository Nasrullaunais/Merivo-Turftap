import { Hourglass } from "lucide-react";

import booking from "../../i18n/en/booking";
import m from "../../i18n/en/myBookings";
import { useNow } from "../../lib/time/useNow";

const TICK_MS = 1000;
const HURRY_MS = 5 * 60_000;

/** How long is left to pay: amber, red in the last 5 minutes, as on the booking's own page. */
export function PayTimer({
  expiresAt,
  onCobalt = false,
}: {
  expiresAt: string;
  onCobalt?: boolean;
}) {
  const leftMs = Date.parse(expiresAt) - useNow(TICK_MS);
  const tone = leftMs <= HURRY_MS ? "tt-tone-bad" : "tt-tone-watch";
  return (
    <span
      className={`${tone} ${onCobalt ? "tt-mine-tone-on" : "tt-tone-text"} flex items-center gap-2 text-sm font-semibold tabular-nums`}
    >
      <Hourglass size={16} aria-hidden className="shrink-0" />
      {m.payLeft(booking.pay.timeLeft(leftMs))}
    </span>
  );
}
