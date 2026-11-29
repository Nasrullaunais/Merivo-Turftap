import { Link, type LinkProps } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  ChevronRight,
  LayoutGrid,
  type LucideIcon,
  MapPin,
  Users,
  Wallet,
} from "lucide-react";
import { useId } from "react";

import { CARD_LINK } from "../../components/CardGrid";
import { Collapse } from "../../components/Collapse";
import { type Hue, sweepIndex, TONE_CLASS } from "../../components/look";
import { TopicTile } from "../../components/TopicTile";
import m from "../../i18n/en/getSetUp";
import type { SetUpPanel, SetUpStep, StepKey } from "./useGetSetUp";

const STEP_LOOK: Record<StepKey, { hue: Hue; icon: LucideIcon }> = {
  venue: { hue: "place", icon: MapPin },
  resources: { hue: "place", icon: LayoutGrid },
  payment: { hue: "money", icon: Wallet },
  staff: { hue: "people", icon: Users },
};

/** Where each step is done, with its form already open. */
function whereDone(step: SetUpStep): LinkProps | undefined {
  switch (step.key) {
    case "venue":
      return { to: "/venues", search: { add: "venue" } };
    case "resources":
      return step.venueId === undefined
        ? undefined
        : {
            to: "/venues/$venueId",
            params: { venueId: step.venueId },
            search: { add: "resource" },
          };
    case "payment":
      return step.venueId === undefined
        ? undefined
        : {
            to: "/venues/$venueId",
            params: { venueId: step.venueId },
            search: { show: "payment" },
          };
    case "staff":
      return { to: "/staff", search: { add: "staff" } };
  }
}

/** TOD-05: a new Owner's steps to a first booking, at the very top of Today. */
export function GetSetUp({ panel }: { panel: SetUpPanel }) {
  const headingId = useId();
  const { steps, popped, isFolding } = panel;
  const required = steps.filter((step) => !step.isOptional);
  const done = required.filter((step) => step.isDone).length;
  const current = required.find((step) => !step.isDone && !step.isLocked)?.key;

  return (
    // Room around the panel so the fold's clipping doesn't cut its shadow.
    <div className="-mx-3 -mt-3">
      <Collapse isOpen={!isFolding}>
        <div className="px-3 pt-3 pb-6">
          <section
            aria-labelledby={headingId}
            className={`@container relative grid gap-4 overflow-hidden tt-panel p-4 sm:p-5 ${isFolding ? "tt-leaving" : ""}`}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -start-24 -top-28 size-72 rounded-full bg-[color-mix(in_oklab,var(--accent)_16%,transparent)] blur-3xl"
            />
            <header className="relative flex flex-wrap items-center gap-x-4 gap-y-2">
              <h2 id={headingId} className="flex-1 text-xl font-semibold tracking-tight">
                {m.title}
              </h2>
              <Progress done={done} of={required.length} />
            </header>
            <ol className="relative grid gap-3 @2xl:grid-cols-2 @5xl:grid-cols-4">
              {steps.map((step, index) => (
                <StepCard
                  key={step.key}
                  step={step}
                  index={index}
                  isCurrent={step.key === current}
                  pops={popped.has(step.key)}
                />
              ))}
            </ol>
          </section>
        </div>
      </Collapse>
    </div>
  );
}

/** One segment per required step, filling in order; all green once every one is done. */
function Progress({ done, of }: { done: number; of: number }) {
  const isComplete = done === of;
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-medium text-muted tabular-nums">{m.progress(done, of)}</span>
      <span
        role="progressbar"
        aria-label={m.title}
        aria-valuemin={0}
        aria-valuemax={of}
        aria-valuenow={done}
        className={`flex gap-1 ${TONE_CLASS.good}`}
      >
        {Array.from({ length: of }, (_, index) => (
          <span
            key={index}
            className={`block h-2 w-8 rounded-full transition-colors duration-(--tt-dur-3) ease-(--tt-ease) ${index >= done ? "bg-[var(--tt-field)]" : isComplete ? "bg-[var(--tt-tone)]" : "bg-accent"}`}
          />
        ))}
      </span>
    </div>
  );
}

// A row while the panel is narrow; when wide, the four stand side by side, tile and arrow on top.
const CARD =
  "group relative grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border p-3 sm:p-4 @5xl:grid-cols-[minmax(0,1fr)_auto] @5xl:items-start @5xl:gap-y-4 transition-[translate,scale,box-shadow,background-color,border-color,opacity] duration-(--tt-dur-2) ease-(--tt-ease)";
const PRESSABLE =
  "cursor-pointer shadow-[var(--tt-shadow-card)] hover:-translate-y-0.5 hover:shadow-[var(--tt-shadow-raised)] active:scale-[0.985]";

function cardLook(step: SetUpStep, isCurrent: boolean) {
  if (isCurrent) return `${CARD} ${PRESSABLE} border-accent bg-accent-soft`;
  if (step.isDone) return `${CARD} border-[var(--tt-line)] bg-[var(--tt-canvas)]`;
  if (step.isLocked)
    return `${CARD} border-dashed border-[var(--tt-line-strong)] bg-[var(--tt-panel)] opacity-60`;
  return `${CARD} ${PRESSABLE} border-[var(--tt-line)] bg-[var(--tt-panel)] hover:border-[var(--tt-line-strong)]`;
}

type CardProps = { step: SetUpStep; index: number; isCurrent: boolean; pops: boolean };

function StepCard({ step, index, isCurrent, pops }: CardProps) {
  const look = STEP_LOOK[step.key];
  const title = m.steps[step.key];
  const link = !step.isDone && !step.isLocked ? whereDone(step) : undefined;
  return (
    <li
      style={sweepIndex(index)}
      className="flex animate-tt-card-in [animation-delay:calc(120ms+var(--i)*60ms)]"
    >
      <div className={cardLook(step, isCurrent)}>
        <TopicTile
          hue={look.hue}
          icon={look.icon}
          size={40}
          className="rounded-xl @5xl:col-start-1 @5xl:row-start-1"
        />
        <div className="grid min-w-0 gap-0.5 @5xl:col-span-2 @5xl:row-start-2">
          {link ? (
            <Link {...link} className={`${CARD_LINK} font-medium`}>
              {title}
            </Link>
          ) : (
            <span className="font-medium">{title}</span>
          )}
          <Detail step={step} />
        </div>
        <End step={step} isCurrent={isCurrent} pops={pops} isPressable={!!link} />
      </div>
    </li>
  );
}

function Detail({ step }: { step: SetUpStep }) {
  const parts: string[] = [];
  if (step.key === "venue" && step.isDone && step.names) parts.push(m.names(step.names));
  if (step.key === "resources" && step.isDone && step.count)
    parts.push(m.resourceCount(step.count));
  if (step.key === "payment" && !step.isDone) {
    parts.push(m.paymentChoices);
    if (step.names?.length) parts.push(m.names(step.names));
  }
  if (step.key === "staff")
    parts.push(step.isDone && step.count ? m.staffCount(step.count) : m.optional);
  if (parts.length === 0) return null;
  return <span className="truncate text-sm text-muted">{parts.join(" · ")}</span>;
}

const END =
  "grid size-9 shrink-0 place-items-center rounded-full @5xl:col-start-2 @5xl:row-start-1";

type EndProps = { step: SetUpStep; isCurrent: boolean; pops: boolean; isPressable: boolean };

function End({ step, isCurrent, pops, isPressable }: EndProps) {
  if (step.isDone)
    return (
      <span
        className={`${END} bg-[var(--tt-tone)] text-white ${TONE_CLASS.good} ${pops ? "animate-tt-pop" : ""}`}
      >
        <Check aria-hidden size={16} strokeWidth={3} />
        <span className="sr-only">{m.done}</span>
      </span>
    );
  if (!isPressable) return null;
  if (isCurrent)
    return (
      <span
        aria-hidden
        className={`${END} bg-accent text-accent-foreground shadow-[var(--tt-shadow-card)] transition-[background-color] duration-(--tt-dur-1) group-hover:bg-accent-hover`}
      >
        <ArrowRight
          size={18}
          className="transition-transform duration-(--tt-dur-2) group-hover:translate-x-0.5"
        />
      </span>
    );
  return (
    <span
      aria-hidden
      className={`${END} bg-[var(--tt-field)] text-muted transition-colors duration-(--tt-dur-1) group-hover:bg-[var(--tt-hover)] group-hover:text-foreground`}
    >
      <ChevronRight
        size={18}
        className="transition-transform duration-(--tt-dur-2) group-hover:translate-x-0.5"
      />
    </span>
  );
}
