import { Link } from "@tanstack/react-router";
import type { CheckIn } from "@turftap/contract/client";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CircleCheck,
  DoorOpen,
  type LucideIcon,
  ScanSearch,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";

import { Avatar } from "../../components/Avatar";
import { CountUp } from "../../components/CountUp";
import { sweepIndex, TONE_CLASS, type Tone } from "../../components/look";
import { SkeletonLine } from "../../components/SkeletonRows";
import m from "../../i18n/en/gym";
import { rememberDeskVenue } from "../../lib/gym/deskVenue";
import type { Show } from "./gymModel";

/** How many faces show before "+N". */
const FACES_SHOWN = 6;

type Needs = { endingSoon: number; owing: number; toCheck: number };

type Props = {
  today: string | undefined;
  timeZone: string | undefined;
  /** `null` when the person can't see check-ins, `undefined` while they load. */
  checkedIn: CheckIn[] | null | undefined;
  /** `undefined` while the memberships load. */
  needs: Needs | undefined;
  onShow: (show: Show) => void;
  pills?: ReactNode;
  canCheckIn: boolean;
  /** The gym picked on the page; the desk opens there. */
  deskVenueId?: number;
  onSell?: () => void;
  /** Keeps the sell action's place while the plans on sale load. */
  isSellLoading: boolean;
};

/** The top of the Gym: who is in today over a heartbeat, what needs a hand, and the two big jobs. */
export function GymHero({ today, timeZone, checkedIn, needs, onShow, pills, ...on }: Props) {
  return (
    <section
      aria-label={m.title}
      className="relative isolate animate-tt-card-in overflow-hidden tt-surface tt-glow tt-hue-membership px-5 py-6 sm:px-8 sm:py-7"
    >
      <Heartbeat />
      {pills && <div className="mb-5 min-w-0">{pills}</div>}
      <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="grid min-w-0 gap-1">
          <div className="text-sm font-medium text-muted">
            {today ? m.longDate(today) : <SkeletonLine label={m.loading} className="h-4 w-40" />}
          </div>
          {checkedIn !== null && <InToday checkedIn={checkedIn} timeZone={timeZone} />}
          <NeedPills needs={needs} onShow={onShow} />
        </div>
        <Actions {...on} />
      </div>
    </section>
  );
}

function InToday({
  checkedIn,
  timeZone,
}: {
  checkedIn: CheckIn[] | undefined;
  timeZone: string | undefined;
}) {
  if (!checkedIn || !timeZone) return <SkeletonLine label={m.loading} className="my-1 h-10 w-56" />;
  const faces = checkedIn.slice(0, FACES_SHOWN);
  const more = checkedIn.length - faces.length;
  return (
    <div className="grid gap-3">
      <h2 className="flex items-center gap-3 text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
        {checkedIn.length > 0 && (
          <span aria-hidden className="relative grid size-3 place-items-center">
            <span className="absolute inset-0 animate-tt-breathe rounded-full bg-[var(--tt-hue)]" />
            <span className="size-3 rounded-full bg-[var(--tt-hue)]" />
          </span>
        )}
        {checkedIn.length === 0 ? (
          m.noneIn
        ) : (
          <span className="shrink-0">
            <CountUp value={checkedIn.length} className="text-[var(--tt-hue)]" /> {m.inToday}
          </span>
        )}
        <Heartbeat inline />
      </h2>
      {faces.length > 0 && (
        <ul aria-label={m.whoIsIn} className="flex items-center ps-1.5">
          {faces.map((checkIn, index) => (
            <li
              key={checkIn.id}
              style={sweepIndex(index)}
              className="-ms-1.5 animate-tt-pop [animation-delay:calc(var(--i)*60ms+200ms)] transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) hover:z-10 hover:-translate-y-1"
            >
              <span title={m.inAt(checkIn.customerName, checkIn.checkedInAt, timeZone)}>
                <Avatar name={checkIn.customerName} size={34} />
              </span>
              <span className="sr-only">
                {m.inAt(checkIn.customerName, checkIn.checkedInAt, timeZone)}
              </span>
            </li>
          ))}
          {more > 0 && (
            <li className="-ms-1.5 grid h-[34px] min-w-[34px] animate-tt-pop place-items-center rounded-full bg-[var(--tt-panel)] px-2 text-xs font-semibold text-muted shadow-[0_0_0_2px_var(--tt-panel)] tabular-nums">
              {m.more(more)}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

type Need = { show: Show; tone: Tone; icon: LucideIcon; label: string };

/** Each count shows those memberships in the list below; nothing waiting says so once. */
function NeedPills({ needs, onShow }: { needs: Needs | undefined; onShow: (show: Show) => void }) {
  if (!needs) return <SkeletonLine label={m.loading} className="mt-3 h-9 w-72" />;
  const all: Need[] = [
    {
      show: "toCheck",
      tone: "busy",
      icon: ScanSearch,
      label: m.need.toCheck(needs.toCheck),
    },
    { show: "owing", tone: "watch", icon: Wallet, label: m.need.owing(needs.owing) },
    {
      show: "endingSoon",
      tone: "watch",
      icon: CalendarClock,
      label: m.need.endingSoon(needs.endingSoon),
    },
  ];
  const counts: Record<string, number> = {
    toCheck: needs.toCheck,
    owing: needs.owing,
    endingSoon: needs.endingSoon,
  };
  const shown = all.filter((need) => counts[need.show]! > 0);
  return (
    <div role="group" aria-label={m.needsYou} className="mt-3 flex flex-wrap gap-2 tt-sweep">
      {shown.length === 0 ? (
        <span className={`tt-pill h-9 animate-tt-pop px-3.5 text-sm ${TONE_CLASS.good}`}>
          <CircleCheck aria-hidden size={15} />
          {m.allClear}
        </span>
      ) : (
        shown.map((need, index) => (
          <button
            key={need.show}
            type="button"
            style={sweepIndex(index)}
            onClick={() => onShow(need.show)}
            className={`group tt-pill h-9 cursor-pointer px-3.5 text-sm outline-none tt-t1 hover:-translate-y-0.5 hover:shadow-[var(--tt-shadow-card)] focus-visible:ring-2 focus-visible:ring-focus active:translate-y-0 active:scale-[0.97] ${TONE_CLASS[need.tone]}`}
          >
            <need.icon aria-hidden size={15} />
            {need.label}
            <ArrowRight
              aria-hidden
              size={14}
              className="-ms-0.5 transition-transform duration-(--tt-dur-2) group-hover:translate-y-0.5 group-hover:rotate-90"
            />
          </button>
        ))
      )}
    </div>
  );
}

// Each job is a tile over its label until the tile is wide enough to lie flat, so a long
// label never squeezes its arrow (the tile is its own container).
const ACTION =
  "group @container relative block h-full w-full cursor-pointer overflow-hidden rounded-2xl border border-[var(--tt-line)] bg-[var(--tt-panel)]/85 text-sm font-semibold shadow-[var(--tt-shadow-card)] outline-none backdrop-blur-sm transition-[translate,box-shadow,border-color,background-color] duration-(--tt-dur-2) ease-(--tt-ease) hover:-translate-y-0.5 hover:border-[color-mix(in_oklab,var(--tt-hue)_35%,transparent)] hover:bg-[var(--tt-panel)] hover:shadow-[var(--tt-shadow-raised)] focus-visible:ring-2 focus-visible:ring-focus active:translate-y-0 active:scale-[0.985]";
const INSIDE =
  "flex h-full flex-col items-center justify-start gap-2.5 p-3 pt-4 text-center @min-[17rem]:flex-row @min-[17rem]:items-center @min-[17rem]:gap-3.5 @min-[17rem]:p-3.5 @min-[17rem]:text-start @min-[17rem]:text-base";

type ActionsProps = Pick<Props, "canCheckIn" | "deskVenueId" | "onSell" | "isSellLoading">;

function Actions({ canCheckIn, deskVenueId, onSell, isSellLoading }: ActionsProps) {
  const canSell = onSell !== undefined || isSellLoading;
  if (!canCheckIn && !canSell) return null;
  const columns = canCheckIn && canSell ? "grid-cols-2" : "grid-cols-1";
  return (
    <div className={`grid gap-3 ${columns} lg:w-[22rem] lg:grid-cols-1`}>
      {canCheckIn && (
        <Link
          to="/check-ins"
          onClick={() => deskVenueId && rememberDeskVenue(deskVenueId)}
          className={ACTION}
        >
          <Inside icon={DoorOpen} label={m.checkIn} />
        </Link>
      )}
      {onSell ? (
        <button type="button" onClick={onSell} className={ACTION}>
          <Inside icon={BadgeCheck} label={m.sell} />
        </button>
      ) : (
        isSellLoading && (
          <SkeletonLine label={m.loading} className="h-full min-h-[74px] w-full rounded-2xl" />
        )
      )}
    </div>
  );
}

function Inside({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <span className={INSIDE}>
      <span
        aria-hidden
        className="tt-tile-solid size-11 shrink-0 transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) group-hover:scale-110 group-hover:-rotate-6"
      >
        <Icon size={22} />
      </span>
      <span className="@min-[17rem]:flex-1">{label}</span>
      <span
        aria-hidden
        className="hidden size-8 shrink-0 place-items-center rounded-full bg-[var(--tt-field)] text-muted transition-[background-color,color] duration-(--tt-dur-2) group-hover:bg-[var(--tt-hue)] group-hover:text-white @min-[17rem]:grid"
      >
        <ArrowRight
          size={16}
          className="transition-transform duration-(--tt-dur-2) group-hover:translate-x-0.5"
        />
      </span>
    </span>
  );
}

const BEAT =
  "M0 110 H300 L314 110 L326 94 L340 110 L354 110 L368 28 L386 150 L402 78 L416 110 H470 L482 98 L494 110 H600";
const INLINE_BEAT = "M0 40 H70 L78 40 L84 32 L90 40 L98 40 L106 6 L116 74 L124 26 L130 40 H200";

/**
 * A heartbeat traced once as the page opens: the Gym's own mark, as Today has its court. Wide,
 * it runs between the counts and the actions; narrower, it follows the headline.
 */
function Heartbeat({ inline = false }: { inline?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox={inline ? "0 0 200 80" : "0 0 600 160"}
      preserveAspectRatio="none"
      className={
        inline
          ? "h-10 min-w-10 flex-1 text-[var(--tt-hue)] opacity-35 lg:hidden [mask-image:linear-gradient(to_right,transparent,black_30%,black_80%,transparent)]"
          : "pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-2/3 w-full text-[var(--tt-hue)] opacity-25 max-lg:hidden [mask-image:linear-gradient(to_right,transparent_30%,black_50%,black_85%,transparent)]"
      }
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        pathLength={1}
        strokeDasharray={1}
        className="animate-tt-draw"
        d={inline ? INLINE_BEAT : BEAT}
      />
    </svg>
  );
}
