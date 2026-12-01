import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { TONE_CLASS, type Tone } from "../../components/look";

type Props = { tone: Tone; icon: LucideIcon; title: string; body: string; action?: ReactNode };

/** Takes the place of the slots when a day has none to pick: hatched like a taken slot, in the tone of why. */
export function DayNotice({ tone, icon: Icon, title, body, action }: Props) {
  return (
    <div
      className={`${TONE_CLASS[tone]} tt-hatch grid animate-tt-rise justify-items-center gap-3 rounded-[1.75rem] px-6 py-12 text-center ring-1 ring-[var(--tt-line)]`}
    >
      <span className="tt-status-badge mb-1 !size-16 !rounded-2xl">
        <Icon size={28} strokeWidth={1.75} aria-hidden />
      </span>
      <h3 className="tt-display text-4xl text-cobalt">{title}</h3>
      <p className="max-w-xs text-sm text-pretty text-muted">{body}</p>
      {action}
    </div>
  );
}
