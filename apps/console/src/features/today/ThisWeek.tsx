import { formatMoney } from "@turftap/ui";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Gauge,
  type LucideIcon,
  Wallet,
  Waypoints,
} from "lucide-react";
import { useId } from "react";

import { ChannelLabel } from "../../components/ChannelLabel";
import { CHANNEL_LOOK } from "../../components/channelLook";
import { CountUp } from "../../components/CountUp";
import { HUE_CLASS, type Hue, TONE_CLASS, type Tone } from "../../components/look";
import { SkeletonCards } from "../../components/SkeletonRows";
import m from "../../i18n/en/today";
import type { Change, ChannelCount, DayBar, Week, WeekNumber } from "./todayModel";

const BAR_DELAY_MS = 260;
const BAR_STAGGER_MS = 40;
const PERCENT = 100;

type Props = { week: Week | undefined; channels: ChannelCount[] | undefined; withGym: boolean };

type Tile = {
  label: string;
  hue: Hue;
  icon: LucideIcon;
  number: WeekNumber;
  format: (value: number) => string;
  /** Bars of a share are drawn against 100%; counts against the week's biggest day. */
  isShare?: boolean;
};

/** TOD-04, SUM-05: this week against the same days last week, for Owners and Managers. */
export function ThisWeek({ week, channels, withGym }: Props) {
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
      {!week || !channels ? (
        <SkeletonCards label={m.loadingWeek} cards={tiles.length + 1} min="16rem" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {tiles.map((tile, index) => (
            <WeekTile key={tile.label} tile={tile} index={index} />
          ))}
          <ChannelsTile channels={channels} index={tiles.length} />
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
      className={`grid animate-tt-card-in gap-3 tt-surface p-4 tt-glow ${HUE_CLASS[tile.hue]}`}
    >
      <div className="flex items-center gap-2.5">
        <span aria-hidden className="tt-tile-solid size-8 rounded-[10px]">
          <tile.icon size={16} />
        </span>
        <h3 className="text-sm font-semibold">{tile.label}</h3>
      </div>
      <div className="flex items-end justify-between gap-4">
        <div className="grid min-w-0 gap-1">
          <CountUp
            value={number.value}
            format={tile.format}
            className="truncate text-3xl font-semibold tracking-tight"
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
            <span className="flex h-12 w-3 items-end overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--tt-hue)_9%,var(--tt-panel))]">
              <span
                className="block w-full origin-bottom animate-tt-bar-up rounded-full"
                style={{
                  height: `${height}%`,
                  background: `linear-gradient(to top, color-mix(in oklab, var(--tt-hue) ${shade}%, var(--tt-panel)), color-mix(in oklab, var(--tt-hue) ${shade * 0.7}%, var(--tt-panel)))`,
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

/** SUM-05: a row per Channel with its count and a bar of its share, in the booking hue. */
function ChannelsTile({ channels, index }: { channels: ChannelCount[]; index: number }) {
  return (
    <article
      aria-label={m.whereFrom}
      style={{ animationDelay: `${index * BAR_STAGGER_MS}ms` }}
      className={`grid animate-tt-card-in gap-3 tt-surface p-4 tt-glow ${HUE_CLASS.booking}`}
    >
      <div className="flex items-center gap-2.5">
        <span aria-hidden className="tt-tile-solid size-8 rounded-[10px]">
          <Waypoints size={16} />
        </span>
        <h3 className="text-sm font-semibold">{m.whereFrom}</h3>
      </div>
      <ul className={`grid gap-2.5 text-sm ${HUE_CLASS.booking}`}>
        {channels.map(({ channel, count, percent }, row) => (
          <li key={channel} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3">
            <span className="truncate text-muted">
              <ChannelLabel channel={channel} />
            </span>
            <CountUp value={count} className="text-right font-semibold" />
            <span
              role="meter"
              aria-label={CHANNEL_LOOK[channel].label}
              aria-valuemin={0}
              aria-valuemax={PERCENT}
              aria-valuenow={percent}
              aria-valuetext={m.share(percent)}
              className="col-span-2 mt-1 h-2 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--tt-hue)_10%,var(--tt-panel))]"
            >
              <span
                className="block h-full origin-left animate-tt-grow rounded-full bg-gradient-to-r from-[color-mix(in_oklab,var(--tt-hue)_55%,white)] to-[var(--tt-hue)]"
                style={{
                  width: `${percent}%`,
                  animationDelay: `${BAR_DELAY_MS + (index + row) * BAR_STAGGER_MS}ms`,
                }}
              />
            </span>
          </li>
        ))}
      </ul>
    </article>
  );
}
