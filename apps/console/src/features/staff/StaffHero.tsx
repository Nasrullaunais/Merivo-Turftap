import { Skeleton } from "@heroui/react";
import { STAFF_ROLES, type StaffRole } from "@turftap/contract";
import type { Staff } from "@turftap/contract/client";
import { type ReactNode, useState } from "react";

import { CARD_LINK } from "../../components/CardGrid";
import { CountUp } from "../../components/CountUp";
import { sweepIndex } from "../../components/look";
import { SkeletonLine } from "../../components/SkeletonRows";
import m from "../../i18n/en/staff";
import tenants from "../../i18n/en/tenants";
import { ROLE_ICONS } from "./roleLook";
import { ReachLegend, ReachStrip } from "./RoleReach";
import { StaffFace } from "./StaffFace";
import { byRoleThenName, whoIs } from "./staffModel";

/** How many faces show before "+N". */
const FACES_SHOWN = 8;

type Props = {
  /** The people at the venue picked in the pills, or everyone; `undefined` while they load. */
  team: Staff[] | undefined;
  /** "across 3 venues" or "at Kick Off Arena", under the headline. */
  where: string | undefined;
  role: StaffRole | undefined;
  onRole: (role: StaffRole | undefined) => void;
  pills?: ReactNode;
};

/** The top of Staff: how many people, their faces, and each role with what it opens, as filters. */
export function StaffHero({ team, where, role, onRole, pills }: Props) {
  // Pointing at a role picks out its faces, as picking it does.
  const [pointed, setPointed] = useState<StaffRole>();
  return (
    <section
      aria-label={m.title}
      className="@container/hero relative isolate animate-tt-card-in overflow-hidden tt-surface tt-glow tt-hue-people px-5 py-6 sm:px-8 sm:py-7"
    >
      {pills && <div className="mb-5 min-w-0">{pills}</div>}
      <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="grid min-w-0 gap-1">
          {team ? (
            <h2 className="text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
              <CountUp value={team.length} className="text-[var(--tt-hue)]" />{" "}
              {m.hero.people(team.length)}
            </h2>
          ) : (
            <SkeletonLine label={m.loading} className="h-12 w-56" />
          )}
          {where && (
            <p key={where} className="animate-tt-fade text-sm font-medium text-muted">
              {where}
            </p>
          )}
        </div>
        <Faces team={team} role={pointed ?? role} />
      </div>
      <ul aria-label={m.byRole} className="mt-6 grid grid-cols-3 gap-2 tt-sweep sm:gap-3">
        {STAFF_ROLES.map((each, index) => (
          <RoleTile
            key={each}
            role={each}
            index={index}
            count={team?.filter((person) => person.role === each).length}
            isOn={role === each}
            onPress={() => onRole(role === each ? undefined : each)}
            onPoint={(isIn) => setPointed(isIn ? each : undefined)}
          />
        ))}
      </ul>
      <ReachLegend className="mt-4" />
    </section>
  );
}

function Faces({ team, role }: { team: Staff[] | undefined; role: StaffRole | undefined }) {
  if (!team)
    return (
      <div className="flex ps-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton
            key={index}
            className="-ms-2 size-10 rounded-full ring-2 ring-[var(--tt-panel)]"
          />
        ))}
      </div>
    );
  const sorted = [...team].sort(byRoleThenName);
  const faces = sorted.slice(0, FACES_SHOWN);
  const more = sorted.length - faces.length;
  return (
    <ul aria-label={m.hero.team} className="flex min-h-11 items-center ps-2">
      {faces.map((person, index) => {
        const label = `${whoIs(person)}, ${tenants.roles[person.role]}`;
        return (
          <li
            key={person.id}
            title={label}
            style={sweepIndex(index)}
            className="-ms-2 animate-tt-pop [animation-delay:calc(var(--i)*50ms+200ms)] transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) hover:z-10 hover:-translate-y-1"
          >
            <span
              className={`block rounded-full transition-[opacity,scale,filter] duration-(--tt-dur-2) ease-(--tt-ease) ${role && person.role !== role ? "scale-90 opacity-30 grayscale" : ""}`}
            >
              <StaffFace name={person.name} size={44} />
            </span>
            <span className="sr-only">{label}</span>
          </li>
        );
      })}
      {more > 0 && (
        <li className="-ms-2 grid h-11 min-w-11 animate-tt-pop place-items-center rounded-full bg-[var(--tt-panel)] px-2 text-sm font-semibold text-muted shadow-[0_0_0_2px_var(--tt-panel)] tabular-nums">
          {m.hero.more(more)}
        </li>
      )}
    </ul>
  );
}

type TileProps = {
  role: StaffRole;
  index: number;
  count: number | undefined;
  isOn: boolean;
  onPress: () => void;
  onPoint: (isIn: boolean) => void;
};

/** One role as a filter that also shows what the role can open. Pressing it again shows everyone. */
function RoleTile({ role, index, count, isOn, onPress, onPoint }: TileProps) {
  const Icon = ROLE_ICONS[role];
  return (
    <li
      style={sweepIndex(index)}
      onPointerEnter={() => onPoint(true)}
      onPointerLeave={() => onPoint(false)}
      className={`group relative flex min-w-0 rounded-2xl border p-3 transition-[translate,scale,box-shadow,background-color,border-color] duration-(--tt-dur-2) ease-(--tt-ease) hover:-translate-y-0.5 hover:shadow-[var(--tt-shadow-raised)] has-[button:active]:translate-y-0 has-[button:active]:scale-[0.985] sm:p-4 ${isOn ? "border-[color-mix(in_oklab,var(--tt-hue)_55%,transparent)] bg-[color-mix(in_oklab,var(--tt-hue)_10%,var(--tt-panel))] ring-2 ring-[color-mix(in_oklab,var(--tt-hue)_20%,transparent)]" : "border-[var(--tt-line)] bg-[var(--tt-panel)]/85 hover:border-[color-mix(in_oklab,var(--tt-hue)_40%,transparent)]"}`}
    >
      <div className="grid w-full min-w-0 gap-3">
        <div className="flex min-w-0 flex-col gap-2 @min-[46rem]/hero:flex-row @min-[46rem]/hero:items-center @min-[46rem]/hero:gap-3">
          <div className="flex items-start justify-between gap-2 @min-[46rem]/hero:contents">
            <span
              aria-hidden
              className="size-9 tt-tile-solid transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) group-hover:-rotate-6 group-hover:scale-105 @min-[46rem]/hero:size-11"
            >
              <Icon size={18} />
            </span>
            <Count
              count={count}
              className="@min-[46rem]/hero:order-last @min-[46rem]/hero:ms-auto"
            />
          </div>
          <span className="grid min-w-0">
            <button
              type="button"
              aria-pressed={isOn}
              onClick={onPress}
              className={`cursor-pointer text-start text-sm leading-tight font-semibold @min-[46rem]/hero:text-base ${CARD_LINK}`}
            >
              {m.rolePlural[role]}
            </button>
            <span className="hidden truncate text-xs text-muted @min-[46rem]/hero:block">
              {m.roleFor[role]}
            </span>
          </span>
        </div>
        <ReachStrip role={role} className="hidden @min-[46rem]/hero:flex" />
      </div>
    </li>
  );
}

function Count({ count, className }: { count: number | undefined; className: string }) {
  if (count === undefined) return <Skeleton className={`h-7 w-6 rounded-md ${className}`} />;
  return (
    <span
      key={count}
      className={`animate-tt-pop text-2xl leading-none font-semibold tabular-nums text-[color-mix(in_oklab,var(--tt-hue)_80%,black)] ${count === 0 ? "opacity-40" : ""} ${className}`}
    >
      {count}
    </span>
  );
}
