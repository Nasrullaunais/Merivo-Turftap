import { formatMoney } from "@turftap/ui";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Gauge,
  type LucideIcon,
  Wallet,
} from "lucide-react";
import { useId } from "react";

import { CountUp } from "../../components/CountUp";
import { HUE_CLASS, type Hue, TONE_CLASS, type Tone } from "../../components/look";
import { SkeletonCards } from "../../components/SkeletonRows";
import { TopicTile } from "../../components/TopicTile";
import m from "../../i18n/en/today";
import type { Change, DayBar, Week, WeekNumber } from "./todayModel";

const BAR_DELAY_MS = 260;
const BAR_STAGGER_MS = 40;
const PERCENT = 100;

type Props = { week: Week | undefined; withGym: boolean };

type Tile = {
  label: string;
  hue: Hue;
  icon: LucideIcon;
  number: WeekNumber;
  format: (value: number) => string;
  /** Bars of a share are drawn against 100%; counts against the week's biggest day. */
  isShare?: boolean;
};

/** TOD-04: this week against the same days last week, for Owners and Managers. */
export function ThisWeek({ week, withGym }: Props) {
  const headingId = useId();
  const tiles: Tile[] = week
    ? [
        {
          label: m.moneyTaken,
          hue: "money",
          icon: Wallet,
          number: week.moneyTaken,
          format: (cents) =>
            formatMoney({ amount: Math.round(cents), currency: week.moneyTaken.currency }),
        },
        {
          label: m.howFull,
          hue: "booking",
          icon: Gauge,
          number: week.fill,
          format: (share) => m.percent(Math.round(share)),
          isShare: true,
        },
        ...(withGym
          ? [
              {
                label: m.activeMemberships,
                hue: "membership" as const,
                icon: BadgeCheck,
                number: week.memberships,
                format: (count: number) => String(Math.round(count)),
              },
            ]
          : []),
      ]
    : [];

  return (
    <section aria-labelledby={headingId} className="grid gap-3">
      <h2 id={headingId} className="text-lg font-semibold tracking-tight">
        {m.thisWeek}
      </h2>
      {!week ? (
        <SkeletonCards label={m.loadingWeek} cards={withGym ? 3 : 2} min="16rem" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {tiles.map((tile, index) => (
            <WeekTile key={tile.label} tile={tile} index={index} />
          ))}
        </div>
      )}
    </section>
  );
}

function WeekTile({ tile, index }: { tile: Tile; index: number }) {
  const { number } = tile;
  return (
    <article
      aria-label={tile.label}
      style={{ animationDelay: `${index * BAR_STAGGER_MS}ms` }}
      className="grid animate-tt-card-in gap-3 tt-panel p-4"
    >
      <div className="flex items-center gap-2.5">
        <TopicTile hue={tile.hue} icon={tile.icon} size={28} />
        <h3 className="text-sm font-medium">{tile.label}</h3>
      </div>
      <div className="flex items-end justify-between gap-4">
        <div className="grid min-w-0 gap-1">
          <CountUp
            value={number.value}
            format={tile.format}
            className="truncate text-2xl font-semibold tracking-tight"
          />
          <ChangeLine change={number.change} />
        </div>
        <DayBars days={number.days} hue={tile.hue} isShare={tile.isShare} delay={index} />
      </div>
    </article>
  );
}

const CHANGE_LOOK: Record<Change["direction"], { tone: Tone; icon: LucideIcon }> = {
  up: { tone: "good", icon: ArrowUpRight },
  down: { tone: "bad", icon: ArrowDownRight },
  same: { tone: "off", icon: ArrowRight },
};

function ChangeLine({ change }: { change: Change | undefined }) {
  if (!change) return <span className="h-5" />;
  const { tone, icon: Icon } = CHANGE_LOOK[change.direction];
  return (
    <span className="flex items-center gap-1.5 text-sm">
      <span
        aria-hidden
        className={`inline-flex items-center gap-0.5 font-semibold tabular-nums tt-tone-text ${TONE_CLASS[tone]}`}
      >
        <Icon size={16} strokeWidth={2.5} />
        {change.direction !== "same" && m.percent(change.percent)}
      </span>
      <span aria-hidden className="text-muted">
        {m.vsLastWeek}
      </span>
      <span className="sr-only">{m.change(change.direction, change.percent)}</span>
    </span>
  );
}

type BarsProps = { days: DayBar[]; hue: Hue; isShare?: boolean; delay: number };

/** One small bar per day, Monday first, growing in just after the tile arrives. */
function DayBars({ days, hue, isShare, delay }: BarsProps) {
  const top = isShare ? PERCENT : Math.max(...days.map((day) => day.value), 0);
  return (
    <div aria-hidden className={`flex shrink-0 items-end gap-1 ${HUE_CLASS[hue]}`}>
      {days.map((day, index) => {
        const height = top === 0 ? 0 : Math.min(1, day.value / top) * PERCENT;
        const shade = day.isToday ? 100 : day.isAhead ? 30 : 55;
        return (
          <div key={day.date} className="grid justify-items-center gap-1">
            <span className="flex h-10 w-2.5 items-end overflow-hidden rounded-[3px] bg-[var(--tt-field)]">
              <span
                className="block w-full origin-bottom animate-tt-bar-up rounded-[3px]"
                style={{
                  height: `${height}%`,
                  background: `color-mix(in oklab, var(--tt-hue) ${shade}%, var(--tt-panel))`,
                  animationDelay: `${BAR_DELAY_MS + (delay * days.length + index) * 20}ms`,
                }}
              />
            </span>
            <span
              className={`text-[10px] leading-none ${day.isToday ? "font-semibold text-foreground" : "text-muted"}`}
            >
              {m.dayLetter(day.date)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
