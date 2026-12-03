import type { LucideIcon } from "lucide-react";
import { type ReactNode, useId } from "react";

import { TONE_CLASS, type Tone } from "./look";

type Props = {
  tone: Tone;
  icon: LucideIcon;
  title: string;
  body: ReactNode;
  /** 1 when the card is the whole page, 2 inside a page with its own title. */
  level?: 1 | 2;
  action?: ReactNode;
};

/** Something is missing or broke: its icon in the tone, what happened, and the one way on. */
export function ProblemCard({ tone, icon: Icon, title, body, level = 2, action }: Props) {
  const Heading = level === 1 ? "h1" : "h2";
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className={`relative isolate grid animate-tt-rise justify-items-center gap-4 overflow-hidden tt-surface tt-glow px-6 py-12 text-center [--tt-hue:var(--tt-tone)] ${TONE_CLASS[tone]}`}
    >
      <span className="relative grid size-20 place-items-center">
        <span aria-hidden className="absolute inset-0 rounded-full bg-[var(--tt-tone)] tt-ripple" />
        <span className="relative grid size-16 place-items-center rounded-full bg-[color-mix(in_oklab,var(--tt-tone)_16%,var(--tt-panel))] text-[var(--tt-tone)]">
          <Icon aria-hidden size={30} strokeWidth={1.75} />
        </span>
      </span>
      <div className="grid max-w-sm gap-1">
        <Heading id={titleId} className="text-2xl font-semibold tracking-tight text-balance">
          {title}
        </Heading>
        <p className="text-muted text-pretty">{body}</p>
      </div>
      {action && <div className="animate-tt-rise [animation-delay:200ms]">{action}</div>}
    </section>
  );
}
