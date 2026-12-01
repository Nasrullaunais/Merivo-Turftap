import { Skeleton } from "@heroui/react";
import { STAFF_ROLES, type StaffRole } from "@turftap/contract";
import type { Staff } from "@turftap/contract/client";
import { type PointerEvent, type ReactNode, useState } from "react";

import { CARD_LINK } from "../../components/CardGrid";
import { CountUp } from "../../components/CountUp";
import { sweepIndex } from "../../components/look";
import { SkeletonLine } from "../../components/SkeletonRows";
import { useGlide } from "../../components/useGlide";
import m from "../../i18n/en/staff";
import tenants from "../../i18n/en/tenants";
import { ROLE_ICONS } from "../../components/roleLook";
import { ReachLegend, ReachStrip } from "./RoleReach";
import { StaffFace } from "./StaffFace";
import { whoIs } from "./staffModel";

/** How many faces show before "+N". */
const FACES_SHOWN = 8;
/** The reach strip's tiles in a role tile while the header is narrow. */
const SMALL_MARK_PX = 15;

type Props = {
  /** The people at the venue picked in the pills, or everyone; `undefined` while they load. */
  team: Staff[] | undefined;
  /** "across 3 venues" or "at Kick Off Arena", under the headline. */
  where: string | undefined;
  role: StaffRole | undefined;
  onRole: (role: StaffRole | undefined) => void;
  /** A face was pressed: show that person's card. */
  onFace: (person: Staff) => void;
  pills?: ReactNode;
};

/** The top of Staff: how many people, their faces, and each role with what it opens, as filters. */
export function StaffHero({ team, where, role, onRole, onFace, pills }: Props) {
  // Pointing at a role picks out its faces, as picking it does.
  const [pointed, setPointed] = useState<StaffRole>();
  return (
    <section
      aria-label={m.title}
      className="@container/hero relative isolate z-[1] animate-tt-card-in overflow-hidden tt-surface tt-glow tt-hue-people px-5 py-6 sm:px-8 sm:py-7"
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
        <Faces team={team} role={pointed ?? role} onFace={onFace} />
      </div>
      <ul
        aria-label={m.byRole}
        className="mt-6 grid gap-2 tt-sweep @min-[26rem]/hero:grid-cols-3 sm:gap-3"
      >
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

type FacesProps = {
  team: Staff[] | undefined;
  role: StaffRole | undefined;
  onFace: (person: Staff) => void;
};

/** The team's faces, in the page's order; each brings that person's card into view. */
function Faces({ team, role, onFace }: FacesProps) {
  const glide = useGlide<HTMLUListElement>();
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
  const faces = team.slice(0, FACES_SHOWN);
  const more = team.length - faces.length;
  return (
    <ul ref={glide} aria-label={m.hero.team} className="flex min-h-11 items-center ps-2">
      {faces.map((person, index) => {
        const label = `${whoIs(person)}, ${tenants.roles[person.role]}`;
        return (
          <li
            key={person.id}
            data-glide={person.id}
            style={sweepIndex(index)}
            className="-ms-2 animate-tt-pop [animation-delay:calc(var(--i)*50ms+200ms)] hover:z-10 has-focus-visible:z-10"
          >
            <button
              type="button"
              title={label}
              aria-label={m.hero.showCard(label)}
              onClick={() => onFace(person)}
              className="block cursor-pointer rounded-full outline-none transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 active:translate-y-0 active:scale-95"
            >
              <span
                className={`block rounded-full transition-[opacity,scale,filter] duration-(--tt-dur-2) ease-(--tt-ease) ${role && person.role !== role ? "scale-90 opacity-30 grayscale" : ""}`}
              >
                <StaffFace name={person.name} size={44} />
              </span>
            </button>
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

/** One role as a filter showing what it opens; pressing it again shows everyone. Rows when the
 * header is narrow, side by side when wider, with what the role is for once there is room. */
function RoleTile({ role, index, count, isOn, onPress, onPoint }: TileProps) {
  const Icon = ROLE_ICONS[role];
  // A tap on a touch screen points for an instant only, which would just flicker the faces.
  const point = (isIn: boolean) => (event: PointerEvent) =>
    event.pointerType !== "touch" && onPoint(isIn);
  return (
    <li
      style={sweepIndex(index)}
      onPointerEnter={point(true)}
      onPointerLeave={point(false)}
      className={`group relative flex min-w-0 rounded-2xl border p-2.5 transition-[translate,scale,box-shadow,background-color,border-color] duration-(--tt-dur-2) ease-(--tt-ease) hover:-translate-y-0.5 hover:shadow-[var(--tt-shadow-raised)] has-[button:active]:translate-y-0 has-[button:active]:scale-[0.985] @min-[26rem]/hero:p-3 @min-[46rem]/hero:p-4 ${isOn ? "border-[color-mix(in_oklab,var(--tt-hue)_55%,transparent)] bg-[color-mix(in_oklab,var(--tt-hue)_10%,var(--tt-panel))] ring-2 ring-[color-mix(in_oklab,var(--tt-hue)_20%,transparent)]" : "border-[var(--tt-line)] bg-[var(--tt-panel)]/85 hover:border-[color-mix(in_oklab,var(--tt-hue)_40%,transparent)]"}`}
    >
      <div className="grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-3 [grid-template-areas:'icon_name_strip_count'] @min-[26rem]/hero:grid-cols-[auto_minmax(0,1fr)] @min-[26rem]/hero:gap-y-2 @min-[26rem]/hero:[grid-template-areas:'icon_count'_'name_name'_'strip_strip'] @min-[46rem]/hero:grid-cols-[auto_minmax(0,1fr)_auto] @min-[46rem]/hero:gap-y-3 @min-[46rem]/hero:[grid-template-areas:'icon_name_count'_'strip_strip_strip']">
        <span
          aria-hidden
          className="size-9 tt-tile-solid transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) [grid-area:icon] group-hover:-rotate-6 group-hover:scale-105 @min-[46rem]/hero:size-11"
        >
          <Icon size={18} />
        </span>
        <span className="grid min-w-0 [grid-area:name] @min-[26rem]/hero:self-end @min-[46rem]/hero:self-center">
          <button
            type="button"
            aria-pressed={isOn}
            onClick={onPress}
            className={`cursor-pointer text-start text-sm leading-tight font-semibold @min-[46rem]/hero:text-base ${CARD_LINK}`}
          >
            {m.rolePlural[role]}
          </button>
          <span className="hidden text-xs leading-snug text-muted @min-[46rem]/hero:line-clamp-2">
            {m.roleFor[role]}
          </span>
        </span>
        <Count count={count} className="justify-self-end [grid-area:count]" />
        <span className="[grid-area:strip] @min-[26rem]/hero:self-start">
          <ReachStrip role={role} size={SMALL_MARK_PX} className="@min-[46rem]/hero:hidden" />
          <ReachStrip role={role} className="hidden @min-[46rem]/hero:flex" />
        </span>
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
