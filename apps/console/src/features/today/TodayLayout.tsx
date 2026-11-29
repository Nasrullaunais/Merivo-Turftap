import type { ReactNode } from "react";

const SECTION_STAGGER_MS = 70;

type Props = {
  /** Until then nothing shows, so the first thing to rise in is what stays. */
  isReady: boolean;
  /** Get set up, or what stands in for a tenant with nothing to run yet; it rises in first. */
  top?: ReactNode;
  /** Nothing to book and no gym yet: the sections would only be empty boxes. */
  onlyTop: boolean;
  needsYou: ReactNode;
  shortcuts: ReactNode;
  nowAndNext: ReactNode;
  side: ReactNode;
};

/**
 * Wide screens put the shortcuts across the top, then a main and a 360px side column; phones
 * stack them with Needs you first. Each part rises in, in order of importance.
 */
export function TodayLayout(props: Props) {
  const { isReady, top, onlyTop, needsYou, shortcuts, nowAndNext, side } = props;
  if (!isReady) return null;
  const parts = [
    { key: "needs", node: needsYou, area: "lg:[grid-area:needs]" },
    { key: "short", node: shortcuts, area: "lg:[grid-area:short]" },
    { key: "now", node: nowAndNext, area: "lg:[grid-area:now]" },
    { key: "side", node: side, area: "grid content-start gap-6 lg:[grid-area:side]" },
  ].filter((part) => part.node && !onlyTop);
  const areas = shortcuts
    ? "lg:grid-rows-[auto_auto_1fr] lg:[grid-template-areas:'short_short'_'needs_side'_'now_side']"
    : "lg:grid-rows-[auto_1fr] lg:[grid-template-areas:'needs_side'_'now_side']";
  const after = top ? 1 : 0;
  return (
    <div>
      {top && <div className="animate-tt-card-in">{top}</div>}
      {parts.length > 0 && (
        <div className={`grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] ${areas}`}>
          {parts.map((part, index) => (
            <div
              key={part.key}
              style={{ animationDelay: `${(index + after) * SECTION_STAGGER_MS}ms` }}
              className={`min-w-0 animate-tt-card-in ${part.area}`}
            >
              {part.node}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
