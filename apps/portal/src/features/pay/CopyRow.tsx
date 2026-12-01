import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

import m from "../../i18n/en/booking";

const COPIED_SHOWN_MS = 1600;

type Props = {
  label: string;
  value: string;
  /** What goes on the clipboard when it differs from what is shown, such as digits only. */
  copyText?: string;
  /** White text for the bank card, or cobalt text on a light panel. */
  onCard?: boolean;
  onCopied?: () => void;
  className?: string;
  valueClassName?: string;
};

/** One bank detail. Tapping it copies it, so typing it into a banking app is one paste. */
export function CopyRow({
  label,
  value,
  copyText = value,
  onCard = false,
  onCopied,
  className = "",
  valueClassName = "text-base font-semibold",
}: Props) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), COPIED_SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = () =>
    void navigator.clipboard?.writeText(copyText).then(
      () => {
        setCopied(true);
        onCopied?.();
      },
      () => setCopied(false),
    );

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={m.pay.copy(label, value)}
      data-copied={copied}
      className={`tt-t1 group flex min-w-0 items-center justify-between gap-2 rounded-2xl px-3 py-2 text-left transition-[background-color,scale] active:scale-[0.98] ${onCard ? "hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-volt data-[copied=true]:bg-white/14" : "hover:bg-[color-mix(in_oklab,var(--accent)_10%,var(--tt-panel))] data-[copied=true]:bg-[color-mix(in_oklab,var(--accent)_14%,var(--tt-panel))]"} ${className}`}
    >
      <span className="grid min-w-0 gap-0.5">
        <span
          className={`text-[11px] font-bold tracking-[0.12em] uppercase ${onCard ? "text-white/70" : "text-muted"}`}
        >
          {label}
        </span>{" "}
        <span className={`truncate tabular-nums ${valueClassName}`}>{value}</span>
      </span>
      <span
        className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-bold transition-[background-color,color] duration-200 ${
          copied
            ? onCard
              ? "bg-volt text-cobalt"
              : "bg-cobalt text-white"
            : onCard
              ? "text-white/65 group-hover:bg-white/12 group-hover:text-white"
              : "text-muted group-hover:bg-white group-hover:text-accent"
        }`}
      >
        {copied ? (
          <Check size={14} strokeWidth={3} aria-hidden className="animate-tt-pop" />
        ) : (
          <Copy
            size={15}
            aria-hidden
            className="transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-110"
          />
        )}
        {copied && <span role="status">{m.pay.copied}</span>}
      </span>
    </button>
  );
}
