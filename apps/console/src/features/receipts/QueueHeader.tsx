import { CircleCheck, CircleX, History, ReceiptText, TriangleAlert } from "lucide-react";

import { HUE_COLOUR, TONE_CLASS, TONE_COLOUR } from "../../components/look";
import { type StateChip, StateChips } from "../../components/StateChips";
import m from "../../i18n/en/receipts";
import type { Lane } from "./receiptVerdict";

type Props = {
  waiting: number;
  /** When the oldest receipt arrived, and whether that was before today. */
  oldest: { since: string; isEarlier: boolean } | undefined;
  now: Date;
  accepted: number;
  rejected: number;
  counts: Record<Lane, number>;
  lane: Lane | undefined;
  onLane: (lane: Lane | undefined) => void;
};

/** PAY-07: how many wait, how far this visit has got, and the two quick ways through them. */
export function QueueHeader({
  waiting,
  oldest,
  now,
  accepted,
  rejected,
  counts,
  lane,
  onLane,
}: Props) {
  const chips: StateChip<Lane>[] = [
    {
      show: undefined,
      label: m.lanes.all,
      icon: ReceiptText,
      colour: HUE_COLOUR.money,
      count: waiting,
    },
    {
      show: "checksPass",
      label: m.lanes.checksPass,
      icon: CircleCheck,
      colour: TONE_COLOUR.good,
      count: counts.checksPass,
    },
    {
      show: "needsALook",
      label: m.lanes.needsALook,
      icon: TriangleAlert,
      colour: TONE_COLOUR.watch,
      count: counts.needsALook,
    },
  ];
  return (
    <section
      aria-label={m.title}
      className="grid gap-5 tt-surface tt-glow tt-hue-money p-4 sm:p-6 lg:col-span-2 [&>*]:min-w-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <div className="flex min-w-0 items-center gap-4">
          <span aria-hidden className="tt-tile-solid size-13 rounded-2xl">
            <ReceiptText size={26} />
          </span>
          <div className="grid min-w-0 gap-0.5">
            <p className="flex items-baseline gap-2.5">
              <span
                key={waiting}
                className="animate-tt-pop text-4xl leading-none font-semibold tracking-tight text-[var(--tt-hue)] tabular-nums"
              >
                {waiting}
              </span>
              <span className="text-lg font-medium">{m.toCheck(waiting)}</span>
            </p>
            {oldest && (
              <p
                className={`flex items-center gap-1.5 text-sm ${oldest.isEarlier ? `font-medium tt-tone-text ${TONE_CLASS.watch}` : "text-muted"}`}
              >
                {oldest.isEarlier && <History aria-hidden size={14} />}
                {m.oldestWaited(oldest.since, now)}
              </p>
            )}
          </div>
        </div>
        <Progress accepted={accepted} rejected={rejected} waiting={waiting} />
      </div>
      <div className="border-t border-[var(--tt-line)] pt-4">
        <StateChips label={m.byLane} chips={chips} show={lane} onShow={onLane} />
      </div>
    </section>
  );
}

type ProgressProps = { accepted: number; rejected: number; waiting: number };

/** A bar that fills green and red as receipts are decided on this visit. */
function Progress({ accepted, rejected, waiting }: ProgressProps) {
  const checked = accepted + rejected;
  const total = checked + waiting;
  const share = (count: number) => `${total === 0 ? 0 : (count / total) * 100}%`;
  return (
    <div className="grid w-full max-w-sm gap-2 sm:w-72">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span key={checked} className="animate-tt-fade font-medium tabular-nums">
          {m.progress(checked, total)}
        </span>
        <span className="flex gap-3 text-xs text-muted tabular-nums">
          {accepted > 0 && (
            <span className={`inline-flex animate-tt-pop items-center gap-1 ${TONE_CLASS.good}`}>
              <CircleCheck aria-hidden size={12} className="text-[var(--tt-tone)]" />
              {m.accepted(accepted)}
            </span>
          )}
          {rejected > 0 && (
            <span className={`inline-flex animate-tt-pop items-center gap-1 ${TONE_CLASS.bad}`}>
              <CircleX aria-hidden size={12} className="text-[var(--tt-tone)]" />
              {m.rejected(rejected)}
            </span>
          )}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={m.progressLabel}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={checked}
        className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--tt-hue)_12%,var(--tt-panel))]"
      >
        <span
          className="rounded-full bg-[var(--tt-tone-good)] transition-[width] duration-500 ease-(--tt-ease)"
          style={{ width: share(accepted) }}
        />
        <span
          className="rounded-full bg-[var(--tt-tone-bad)] transition-[width] duration-500 ease-(--tt-ease)"
          style={{ width: share(rejected) }}
        />
      </div>
    </div>
  );
}
