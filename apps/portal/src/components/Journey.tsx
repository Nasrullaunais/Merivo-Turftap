import {
  CalendarCheck,
  Check,
  CircleCheck,
  Hourglass,
  Landmark,
  type LucideIcon,
  ReceiptText,
  ScanSearch,
  Store,
} from "lucide-react";

import m from "../i18n/en/booking";
import { arrivalDelay } from "./look";

type Chip = { text: string; icon: LucideIcon };
/** `tone` is set for the steps that end in a state: checking (teal) and booked (green). */
type Step = { label: string; icon: LucideIcon; tone?: string; chip?: Chip };

type Props = {
  /** Whether money is sent online first, or all of it is paid at the venue. */
  online: boolean;
  /** Steps before this one are done; past the last, all are. */
  at: number;
  /** The Payment Time Limit, shown under the transfer step. */
  timeLimit?: string;
  /** The venue is checking the receipt, so the last step shows that. */
  checking?: boolean;
  /** A membership is bought, then active; a booking is confirmed, then booked. */
  what?: "booking" | "membership";
  /** Drawn on cobalt: volt for done, white for where you are. */
  onBand?: boolean;
};

// Written out in full so Tailwind finds each class name.
const LOOKS = {
  light: {
    done: "bg-cobalt text-volt",
    now: "bg-accent text-white shadow-[0_6px_16px_-6px_var(--accent)]",
    nowToned: "bg-[var(--tt-tone)] text-white shadow-[0_6px_16px_-6px_var(--tt-tone)]",
    later: "bg-[var(--tt-panel)] text-muted shadow-[inset_0_0_0_1.5px_var(--tt-line-strong)]",
    lineDone: "bg-cobalt",
    lineLater:
      "bg-[repeating-linear-gradient(90deg,var(--tt-line-strong)_0_5px,transparent_5px_9px)]",
    label: "text-ink",
    labelLater: "text-muted",
    chip: "bg-[color-mix(in_oklab,var(--tt-tone)_16%,white)] text-[color-mix(in_oklab,var(--tt-tone)_60%,black)]",
    beacon: "[--tt-tone:var(--accent)]",
  },
  band: {
    done: "bg-volt text-cobalt",
    now: "bg-white text-cobalt shadow-[0_6px_20px_-6px_rgb(255_255_255/0.6)]",
    nowToned: "bg-[var(--tt-tone)] text-white",
    later: "text-white/70 shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.3)]",
    lineDone: "bg-volt",
    lineLater:
      "bg-[repeating-linear-gradient(90deg,rgb(255_255_255/0.3)_0_5px,transparent_5px_9px)]",
    label: "text-white",
    labelLater: "text-white/70",
    chip: "bg-white/10 text-white ring-1 ring-white/20",
    beacon: "[--tt-tone:white]",
  },
};

/** BKG-02, PAY-01, MEM-02: the whole way from confirming to booked, and where the customer is on it. */
export function Journey({
  online,
  at,
  timeLimit,
  checking = false,
  what = "booking",
  onBand = false,
}: Props) {
  const look = onBand ? LOOKS.band : LOOKS.light;
  const words = what === "booking" ? m.journey : { ...m.journey, ...m.journey.membership };
  const booked: Step = checking
    ? {
        label: words.booked,
        icon: ScanSearch,
        tone: "tt-tone-busy",
        chip: { text: m.journey.checking, icon: ScanSearch },
      }
    : { label: words.booked, icon: CircleCheck, tone: "tt-tone-good" };
  const steps: Step[] = online
    ? [
        { label: words.confirm, icon: CalendarCheck },
        {
          label: m.journey.transfer,
          icon: Landmark,
          chip: timeLimit ? { text: timeLimit, icon: Hourglass } : undefined,
        },
        { label: m.journey.receipt, icon: ReceiptText },
        booked,
      ]
    : [
        { label: m.journey.confirm, icon: CalendarCheck },
        booked,
        { label: m.journey.payThere, icon: Store },
      ];

  return (
    <ol aria-label={m.journey.title} className="flex">
      {steps.map((step, index) => {
        const state = index < at ? "done" : index === at ? "now" : "later";
        const Icon = state === "done" ? Check : step.icon;
        const dot =
          state === "done"
            ? look.done
            : state === "now"
              ? step.tone
                ? look.nowToned
                : look.now
              : look.later;
        return (
          <li
            key={step.label}
            aria-current={state === "now" ? "step" : undefined}
            className={`${step.tone ?? "tt-tone-watch"} relative grid flex-1 animate-tt-rise content-start justify-items-center gap-2 text-center`}
            style={arrivalDelay(index, 160)}
          >
            {index > 0 && (
              <span
                aria-hidden
                className={`absolute top-[19px] right-[calc(50%+26px)] left-[calc(-50%+26px)] h-[3px] overflow-hidden rounded-full ${look.lineLater}`}
              >
                {index <= at && (
                  <span
                    className={`block h-full origin-left animate-tt-grow rounded-full ${look.lineDone}`}
                    style={{ animationDelay: `${200 + index * 120}ms` }}
                  />
                )}
              </span>
            )}
            <span
              className={`relative grid size-10 place-items-center rounded-full transition-colors duration-300 ${dot}`}
            >
              {state === "now" && (
                <span className={`tt-beacon ${step.tone ? "" : look.beacon}`} aria-hidden />
              )}
              <Icon
                size={18}
                strokeWidth={state === "done" ? 3 : 2}
                aria-hidden
                className={`relative ${state === "done" ? "animate-tt-pop" : ""}`}
              />
            </span>
            <span
              className={`text-xs leading-tight font-semibold ${state === "later" ? look.labelLater : look.label}`}
            >
              {step.label}
              {state === "done" && <span className="sr-only">, {m.journey.done}</span>}
            </span>
            {step.chip && state !== "done" && (
              <span
                className={`inline-flex h-5 items-center gap-1 rounded-full px-1.5 text-[11px] font-semibold whitespace-nowrap ${look.chip}`}
              >
                <step.chip.icon size={11} aria-hidden />
                {step.chip.text}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
