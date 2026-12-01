import type { Resource, Venue } from "@turftap/contract/client";

import slots from "../i18n/en/slots";
import { TONE_CLASS } from "./look";
import { todayLook } from "./todayLook";
import { useFreeToday } from "./useFreeToday";

/**
 * The rest of today on a picture card: what it says ("Free from 4:30 PM"), then a bar per start
 * time, tall and lit when free, low and dim when taken, from the next one to closing.
 */
export function TodayStrip({ resources, venue }: { resources: readonly Resource[]; venue: Venue }) {
  const today = useFreeToday(resources, venue);
  if (!today) {
    return (
      <div aria-hidden className="tt-today tt-waiting">
        <span className="h-5 w-2/3 rounded-full bg-white/15" />
        <span className="h-7 rounded-md bg-white/10" />
      </div>
    );
  }
  const look = todayLook(today, venue.timeZone);
  const day = today.kind === "over" ? [] : today.day;
  const first = day[0];
  const last = day.at(-1);
  return (
    <div className="tt-today">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <span className={`${TONE_CLASS[look.tone]} relative inline-grid`}>
          <span className="tt-dot" />
          {look.live && <span className="tt-beacon" />}
        </span>
        {look.text}
      </p>
      {first && last && (
        <div aria-hidden className="grid gap-1.5">
          <div className="tt-today-bars">
            {day.map((slot, index) => (
              <span
                key={slot.startsAt}
                data-free={slot.free}
                style={{ "--i": index } as React.CSSProperties}
              />
            ))}
          </div>
          <div className="flex justify-between text-[0.6875rem] font-medium text-white/65 tabular-nums">
            <span>{slots.clock(first.startsAt, venue.timeZone)}</span>
            <span>{slots.clock(last.endsAt, venue.timeZone)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
