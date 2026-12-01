import { STAFF_ROLES, type StaffRole } from "@turftap/contract";
import { Check, Eye, Minus } from "lucide-react";
import { Fragment, useId } from "react";

import { HUE_CLASS, sweepIndex } from "../../components/look";
import m from "../../i18n/en/staff";
import tenants from "../../i18n/en/tenants";
import { ROLE_ICONS } from "../../components/roleLook";
import { AREAS, ROLE_REACH, type Reach } from "./roleLook";

type Props = { picked: StaffRole | undefined; onPick: (role: StaffRole) => void };

/**
 * SIG-03, SIG-05: the roles side by side as cards, with what each opens lined up row by row
 * against the names of the parts on the left, so the choice explains itself.
 */
export function RoleCards({ picked, onPick }: Props) {
  const reachId = useId();
  return (
    <div className="grid grid-cols-[minmax(0,1.15fr)_repeat(3,minmax(0,1fr))] grid-rows-[auto_repeat(6,auto)] gap-x-1.5 sm:gap-x-2.5">
      <div aria-hidden className="row-span-full grid grid-rows-subgrid">
        <span />
        {AREAS.map(({ key, hue, icon: Icon }) => (
          <span
            key={key}
            className={`flex min-h-11 items-center gap-2 border-t border-[var(--tt-line)] py-1.5 text-xs leading-tight font-medium text-muted sm:text-sm ${HUE_CLASS[hue]}`}
          >
            <Icon size={15} className="hidden shrink-0 text-[var(--tt-hue)] sm:block" />
            {m.areas[key]}
          </span>
        ))}
      </div>
      {STAFF_ROLES.map((role, index) => (
        <Fragment key={role}>
          <RoleColumn
            role={role}
            index={index}
            isPicked={role === picked}
            reachId={`${reachId}-${role}`}
            onPick={() => onPick(role)}
          />
          {/* Out of the button, so it is the button's description and not part of its name. */}
          <span id={`${reachId}-${role}`} className="sr-only">
            {[
              m.roleFor[role],
              ...AREAS.map(({ key }) => `${m.areas[key]}: ${m.reach[ROLE_REACH[role][key]]}`),
            ].join(". ")}
          </span>
        </Fragment>
      ))}
    </div>
  );
}

type ColumnProps = {
  role: StaffRole;
  index: number;
  isPicked: boolean;
  reachId: string;
  onPick: () => void;
};

function RoleColumn({ role, index, isPicked, reachId, onPick }: ColumnProps) {
  const Icon = ROLE_ICONS[role];
  return (
    <button
      type="button"
      aria-pressed={isPicked}
      aria-label={tenants.roles[role]}
      aria-describedby={reachId}
      onClick={onPick}
      style={sweepIndex(index)}
      className={`group row-span-full grid animate-tt-card-in cursor-pointer grid-rows-subgrid rounded-2xl border text-center outline-none tt-hue-people [animation-delay:calc(var(--i)*60ms)] transition-[translate,box-shadow,border-color,background-color,scale] duration-(--tt-dur-2) ease-(--tt-ease) hover:-translate-y-1 hover:shadow-[var(--tt-shadow-raised)] focus-visible:ring-2 focus-visible:ring-focus active:translate-y-0 active:scale-[0.98] ${isPicked ? "border-accent bg-accent-soft/60 ring-2 ring-accent/20" : "border-[var(--tt-line)] bg-[var(--tt-panel)] hover:border-[color-mix(in_oklab,var(--tt-hue)_45%,transparent)]"}`}
    >
      <span className="relative isolate grid justify-items-center gap-1.5 overflow-hidden rounded-t-2xl tt-glow px-1.5 pt-3.5 pb-3 sm:px-3">
        <span className="relative">
          <span
            aria-hidden
            className="size-10 tt-tile-solid transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) group-hover:-rotate-6 group-hover:scale-110 sm:size-12"
          >
            <Icon size={20} />
          </span>
          <span
            aria-hidden
            className={`absolute -end-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-accent text-accent-foreground ring-2 ring-[var(--tt-panel)] transition-[opacity,scale] duration-(--tt-dur-2) ease-(--tt-ease-pop) ${isPicked ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
          >
            <Check size={12} strokeWidth={3.5} />
          </span>
        </span>
        <span className="text-sm leading-tight font-semibold tracking-tight sm:text-base">
          {tenants.roles[role]}
        </span>
        <span className="hidden text-xs leading-snug text-muted sm:block">{m.roleFor[role]}</span>
      </span>
      {AREAS.map(({ key, hue }) => (
        <span
          key={key}
          aria-hidden
          className="grid place-items-center border-t border-[var(--tt-line)] py-1.5"
        >
          <ReachMark reach={ROLE_REACH[role][key]} className={HUE_CLASS[hue]} />
        </span>
      ))}
    </button>
  );
}

/** As on the cards' strips: solid in the part's hue to change it, outlined to look, a dash when shut. */
function ReachMark({ reach, className }: { reach: Reach; className: string }) {
  if (reach === "change")
    return (
      <span
        className={`grid size-6 place-items-center rounded-lg bg-[var(--tt-hue)] text-white shadow-[0_3px_8px_-3px_var(--tt-hue)] ${className}`}
      >
        <Check size={14} strokeWidth={3} />
      </span>
    );
  if (reach === "look")
    return (
      <span
        className={`grid size-6 place-items-center rounded-lg bg-[var(--tt-panel)] text-[var(--tt-hue)] shadow-[inset_0_0_0_1.5px_color-mix(in_oklab,var(--tt-hue)_45%,transparent)] ${className}`}
      >
        <Eye size={13} strokeWidth={2.25} />
      </span>
    );
  return <Minus size={16} className="text-muted opacity-40" />;
}
