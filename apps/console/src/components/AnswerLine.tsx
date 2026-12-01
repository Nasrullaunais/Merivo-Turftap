import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Collapse } from "./Collapse";

/** `id` changes with the answer, so a changed answer pops in. */
export type AnswerChip<Step extends string> = {
  step: Step;
  id: string;
  icon: LucideIcon;
  label: ReactNode;
};

type Props<Step extends string> = {
  /** What the answers add up to, such as "Booking so far". */
  label: string;
  /** Heard before each answer: pressing it goes back to change it. */
  changeLabel: string;
  chips: AnswerChip<Step>[];
  current: Step;
  onChange: (step: Step) => void;
};

const PART =
  "inline-flex h-10 max-w-full cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium outline-none select-none tt-t1 hover:bg-[var(--tt-panel)] focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.98] aria-[current=step]:bg-[var(--tt-panel)] aria-[current=step]:shadow-[var(--tt-shadow-card)]";

/** A step-by-step form's answers folded into one line; pressing a part goes back to change it. */
export function AnswerLine<Step extends string>({
  label,
  changeLabel,
  chips,
  current,
  onChange,
}: Props<Step>) {
  return (
    <Collapse isOpen={chips.length > 0}>
      <div className="pb-5">
        <ol
          aria-label={label}
          className="flex flex-wrap items-center gap-1 rounded-2xl bg-accent-soft p-1 text-accent-soft-foreground"
        >
          {chips.map(({ step, id, icon: Icon, label: answer }) => (
            <li key={step} className="flex max-w-full animate-tt-pop">
              <button
                type="button"
                aria-current={step === current ? "step" : undefined}
                onClick={() => onChange(step)}
                className={PART}
              >
                <Icon aria-hidden size={16} className="shrink-0" />
                <span className="sr-only">{changeLabel}</span>{" "}
                <span key={id} className="animate-tt-pop truncate">
                  {answer}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </Collapse>
  );
}
