import type { LucideIcon } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";

import { Collapse } from "./Collapse";
import { SmoothHeight } from "./SmoothHeight";

/** An answered step, folded into the line on top; `id` changes with the answer so it pops. */
export type StepAnswer = { id: string; icon: LucideIcon; label: ReactNode };

export type FlowStep<K extends string> = {
  key: K;
  title: string;
  answer?: StepAnswer;
  body: () => ReactNode;
};

type Props<K extends string> = {
  steps: FlowStep<K>[];
  current: K;
  onGo: (key: K) => void;
  /** Names the line of answers for screen readers, such as "Venue so far". */
  answersLabel: string;
  changeLabel: string;
};

const PART =
  "inline-flex h-10 max-w-full cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium outline-none select-none tt-t1 hover:bg-[var(--tt-panel)] focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.98] aria-[current=step]:bg-[var(--tt-panel)] aria-[current=step]:shadow-[var(--tt-shadow-card)]";

/**
 * One question at a time (console-design.md §9 "Form"): answered steps fold into a line on top
 * that goes back to them, and each new question slides in from the side it came from.
 */
export function StepFlow<K extends string>({ steps, current, onGo, ...labels }: Props<K>) {
  const index = steps.findIndex((step) => step.key === current);
  // The side a new question slides in from, worked out when the step changes.
  const [shown, setShown] = useState({ index, motion: "" });
  if (shown.index !== index) setShown({ index, motion: index > shown.index ? "next" : "previous" });
  const { motion } = shown;
  const headingId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const hasMoved = useRef(false);

  useEffect(() => {
    // Keyboard users land on the new question; a step with a field focuses it itself.
    const section = heading.current?.parentElement;
    if (hasMoved.current && !section?.contains(document.activeElement))
      heading.current?.focus({ preventScroll: true });
    hasMoved.current = true;
  }, [index]);

  const step = steps[index]!;
  const answered = steps.filter((each) => each.answer);
  return (
    <div className="grid">
      <Collapse isOpen={answered.length > 0}>
        <div className="pb-5">
          <ol
            aria-label={labels.answersLabel}
            className="flex flex-wrap items-center gap-1 rounded-2xl bg-accent-soft p-1 text-accent-soft-foreground"
          >
            {answered.map(({ key, answer }) => {
              const Icon = answer!.icon;
              return (
                <li key={key} className="flex max-w-full animate-tt-pop">
                  <button
                    type="button"
                    aria-current={key === current ? "step" : undefined}
                    onClick={() => onGo(key)}
                    className={PART}
                  >
                    <Icon aria-hidden size={16} className="shrink-0" />
                    <span className="sr-only">{labels.changeLabel}</span>{" "}
                    <span key={answer!.id} className="animate-tt-pop truncate">
                      {answer!.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </Collapse>
      <div className="relative">
        <Progress at={index} of={steps.length} />
        <SmoothHeight>
          <section
            key={step.key}
            aria-labelledby={headingId}
            className={`grid gap-4 ${motion === "next" ? "animate-tt-from-next" : motion === "previous" ? "animate-tt-from-previous" : ""}`}
          >
            <h3
              id={headingId}
              ref={heading}
              tabIndex={-1}
              className="pe-24 text-lg font-semibold tracking-tight text-foreground outline-none"
            >
              {step.title}
            </h3>
            {step.body()}
          </section>
        </SmoothHeight>
      </div>
    </div>
  );
}

/** Where this question sits among the others: a short segment each, filled up to this one. */
function Progress({ at, of }: { at: number; of: number }) {
  return (
    <span aria-hidden className="absolute end-0 top-2.5 z-10 flex gap-1">
      {Array.from({ length: of }, (_, index) => (
        <span
          key={index}
          className={`h-1.5 rounded-full transition-[width,background-color] duration-(--tt-dur-3) ease-(--tt-ease) ${index === at ? "w-6 bg-accent" : index < at ? "w-3 bg-accent/50" : "w-3 bg-[var(--tt-field)]"}`}
        />
      ))}
    </span>
  );
}
