import type { ReactNode } from "react";

const SECTION_STAGGER_MS = 70;

type Props = {
  needsYou: ReactNode;
  shortcuts: ReactNode;
  nowAndNext: ReactNode;
  side: ReactNode;
};

/**
 * Wide screens put the shortcuts across the top, then a main and a 360px side column; phones
 * stack them with Needs you first. Each part rises in, in order of importance.
 */
export function TodayLayout({ needsYou, shortcuts, nowAndNext, side }: Props) {
  const parts = [
    { key: "needs", node: needsYou, area: "lg:[grid-area:needs]" },
    { key: "short", node: shortcuts, area: "lg:[grid-area:short]" },
    { key: "now", node: nowAndNext, area: "lg:[grid-area:now]" },
    { key: "side", node: side, area: "grid content-start gap-6 lg:[grid-area:side]" },
  ].filter((part) => part.node);
  const areas = shortcuts
    ? "lg:grid-rows-[auto_auto_1fr] lg:[grid-template-areas:'short_short'_'needs_side'_'now_side']"
    : "lg:grid-rows-[auto_1fr] lg:[grid-template-areas:'needs_side'_'now_side']";
  return (
    <div className={`grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] ${areas}`}>
      {parts.map((part, index) => (
        <div
          key={part.key}
          style={{ animationDelay: `${index * SECTION_STAGGER_MS}ms` }}
          className={`min-w-0 animate-tt-card-in ${part.area}`}
        >
          {part.node}
        </div>
      ))}
    </div>
  );
}
