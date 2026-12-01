import type { Money } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";
import { CircleX, LoaderCircle } from "lucide-react";
import { useEffect, useRef } from "react";

import m from "../../i18n/en/myBookings";

type Props = {
  title: string;
  /** What cancelling gives up. */
  body: string;
  paid: Money;
  open: boolean;
  cancelling: boolean;
  onKeep: () => void;
  onCancel: () => void;
};

/** BKG-06, MEM-02: asks before cancelling, folded open under the booking or membership it is about. */
export function CancelPanel({ title, body, paid, open, cancelling, onKeep, onCancel }: Props) {
  const keepButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) keepButton.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <div data-open={open} inert={!open} className="tt-collapse">
      <div>
        <section
          aria-label={title}
          className={`tt-tone-bad mx-3 mb-3 grid gap-4 rounded-[1.25rem] bg-[color-mix(in_oklab,var(--tt-tone)_7%,var(--tt-panel))] p-4 text-[var(--tt-ink)] shadow-[inset_0_0_0_1.5px_color-mix(in_oklab,var(--tt-tone)_22%,transparent)] transition-transform duration-300 ease-[var(--tt-ease-pop)] ${open ? "scale-100" : "scale-95"}`}
        >
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--tt-tone)] text-white shadow-[0_8px_18px_-8px_var(--tt-tone)]">
              <CircleX size={22} aria-hidden />
            </span>
            <div className="grid gap-1">
              <h4 className="tt-display text-[1.75rem] text-[color-mix(in_oklab,var(--tt-tone)_70%,black)]">
                {title}
              </h4>
              <p className="text-sm text-pretty text-muted">{body}</p>
              {paid.amount > 0 && (
                <p className="text-sm font-medium text-pretty">
                  {m.confirmCancel.paid(formatMoney(paid))}
                </p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
            <button
              ref={keepButton}
              type="button"
              onClick={onKeep}
              disabled={cancelling}
              className="tt-mine-quiet disabled:opacity-50"
            >
              {m.confirmCancel.keep}
            </button>
            <button
              type="button"
              onClick={onCancel}
              disabled={cancelling}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[var(--tt-tone)] px-5 text-sm font-bold text-white shadow-[0_8px_18px_-8px_var(--tt-tone)] transition-[background-color,scale] duration-200 hover:bg-[color-mix(in_oklab,var(--tt-tone)_86%,black)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--tt-tone)] active:scale-[0.96] disabled:opacity-80"
            >
              {cancelling && <LoaderCircle size={16} aria-hidden className="animate-spin" />}
              {m.confirmCancel.yes}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
