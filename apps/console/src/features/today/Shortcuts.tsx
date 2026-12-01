import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, CalendarPlus, DoorOpen, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { HUE_CLASS } from "../../components/look";
import m from "../../i18n/en/today";
import { rememberDeskVenue } from "../../lib/gym/deskVenue";

type Props = {
  /** Each is left out when the person's role or venues don't allow it. */
  onWalkIn?: () => void;
  checkIn: boolean;
  /** The gym the desk opens at, when Today shows only one. */
  checkInAt?: number;
  onSell?: () => void;
};

const COLUMNS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
};

// In a narrow cell (a phone, an upright tablet) each shortcut is a tile over its label; wider, it lies flat.
const SHORTCUT =
  "group relative flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2.5 overflow-hidden rounded-2xl border border-[var(--tt-line)] bg-[var(--tt-panel)]/85 p-3 text-center text-sm font-semibold shadow-[var(--tt-shadow-card)] outline-none backdrop-blur-sm transition-[translate,box-shadow,border-color,background-color] duration-(--tt-dur-2) ease-(--tt-ease) hover:-translate-y-0.5 hover:border-[color-mix(in_oklab,var(--tt-hue)_35%,transparent)] hover:bg-[var(--tt-panel)] hover:shadow-[var(--tt-shadow-raised)] focus-visible:ring-2 focus-visible:ring-focus active:translate-y-0 active:scale-[0.985] @min-[16rem]:flex-row @min-[16rem]:justify-start @min-[16rem]:gap-3.5 @min-[16rem]:p-3.5 @min-[16rem]:text-start @min-[16rem]:text-base";

/** TOD-02: the counter's common jobs, one press away. */
export function Shortcuts({ onWalkIn, checkIn, checkInAt, onSell }: Props) {
  const shortcuts: { key: string; shortcut: ReactNode }[] = [];
  if (onWalkIn)
    shortcuts.push({
      key: "walkIn",
      shortcut: (
        <button type="button" onClick={onWalkIn} className={`${SHORTCUT} ${HUE_CLASS.booking}`}>
          <Inside icon={CalendarPlus} label={m.walkIn} />
        </button>
      ),
    });
  if (checkIn)
    shortcuts.push({
      key: "checkIn",
      shortcut: (
        <Link
          to="/check-ins"
          onClick={() => checkInAt && rememberDeskVenue(checkInAt)}
          className={`${SHORTCUT} ${HUE_CLASS.membership}`}
        >
          <Inside icon={DoorOpen} label={m.checkIn} />
        </Link>
      ),
    });
  if (onSell)
    shortcuts.push({
      key: "sell",
      shortcut: (
        <button type="button" onClick={onSell} className={`${SHORTCUT} ${HUE_CLASS.membership}`}>
          <Inside icon={BadgeCheck} label={m.sell} />
        </button>
      ),
    });
  if (shortcuts.length === 0) return null;

  return (
    <nav aria-label={m.shortcuts}>
      <ul className={`grid gap-3 ${COLUMNS[shortcuts.length]}`}>
        {shortcuts.map(({ key, shortcut }) => (
          <li key={key} className="@container">
            {shortcut}
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Inside({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <>
      <span
        aria-hidden
        className="tt-tile-solid size-11 transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) group-hover:scale-110 group-hover:-rotate-6"
      >
        <Icon size={22} />
      </span>
      <span className="@min-[16rem]:flex-1">{label}</span>
      <span
        aria-hidden
        className="hidden size-8 place-items-center rounded-full bg-[var(--tt-field)] text-muted transition-[background-color,color] duration-(--tt-dur-2) group-hover:bg-[var(--tt-hue)] group-hover:text-white @min-[16rem]:grid"
      >
        <ArrowRight
          size={16}
          className="transition-transform duration-(--tt-dur-2) group-hover:translate-x-0.5"
        />
      </span>
    </>
  );
}
