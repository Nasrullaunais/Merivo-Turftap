import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { TONE_CLASS, type Tone } from "../../components/look";
import { PageBand } from "../../components/PageBand";
import type { Offer } from "../../components/sportLook";

const RING_DELAYS_MS = [520, 900];

type Props = {
  offers: Offer[];
  tone: Tone;
  icon: LucideIcon;
  title: string;
  body?: string;
  /** The way forward, such as Book again: the page's one volt button. */
  action?: ReactNode;
  /** The steps, when the booking went through them. */
  journey?: ReactNode;
  ticket: ReactNode;
};

/**
 * Where a booking or membership stands once there is nothing to pay online. The state's badge
 * lands on the band; good news gets volt rings.
 */
export function Outcome({ offers, tone, icon: Icon, title, body, action, journey, ticket }: Props) {
  const good = tone === "good";
  return (
    <>
      <PageBand
        offers={offers}
        alternate
        top={
          <span className={`${TONE_CLASS[tone]} tt-outcome-badge mt-2`}>
            {(good ? RING_DELAYS_MS : RING_DELAYS_MS.slice(0, 1)).map((delay) => (
              <span
                key={delay}
                aria-hidden
                className="tt-outcome-ring"
                style={
                  {
                    "--tt-ring-delay": `${delay}ms`,
                    "--tt-ring": good ? "var(--tt-volt)" : "white",
                  } as React.CSSProperties
                }
              />
            ))}
            <Icon size={38} strokeWidth={2} aria-hidden />
          </span>
        }
        title={title}
      >
        {body && <p className="w-full max-w-md text-lg text-pretty">{body}</p>}
        {action && <div className="mt-2">{action}</div>}
      </PageBand>
      <div className="tt-sheet">
        <div className="mx-auto grid max-w-xl grid-cols-[minmax(0,1fr)] gap-6 px-4 pt-8 pb-24 sm:pt-10 lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_440px] lg:items-start lg:gap-10">
          {journey && (
            <div
              className="tt-arrive rounded-[2rem] bg-[var(--tt-panel)] px-4 py-6 shadow-[var(--tt-shadow-card)] ring-1 ring-[var(--tt-line)] sm:px-6"
              style={{ "--tt-arrive-delay": "240ms" } as React.CSSProperties}
            >
              {journey}
            </div>
          )}
          <div
            className={`animate-tt-card-in [animation-delay:360ms] ${journey ? "" : "lg:max-w-xl"}`}
          >
            {ticket}
          </div>
        </div>
      </div>
    </>
  );
}
