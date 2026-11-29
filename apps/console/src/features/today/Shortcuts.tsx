import { Link } from "@tanstack/react-router";
import { BadgeCheck, CalendarPlus, ChevronRight, DoorOpen, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import type { Hue } from "../../components/look";
import { TopicTile } from "../../components/TopicTile";
import m from "../../i18n/en/today";

type Props = {
  /** Each is left out when the person's role or venues don't allow it. */
  onWalkIn?: () => void;
  checkIn: boolean;
  onSell?: () => void;
};

const COLUMNS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
};

// On a phone each shortcut is a tile over its label; from `sm` up they lie flat.
const SHORTCUT =
  "group flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 tt-card p-3 text-center text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.985] sm:flex-row sm:justify-start sm:gap-3 sm:p-4 sm:text-start sm:text-base";

/** TOD-02: the counter's common jobs, one press away. */
export function Shortcuts({ onWalkIn, checkIn, onSell }: Props) {
  const shortcuts: { key: string; shortcut: ReactNode }[] = [];
  if (onWalkIn)
    shortcuts.push({
      key: "walkIn",
      shortcut: (
        <button type="button" onClick={onWalkIn} className={SHORTCUT}>
          <Inside hue="booking" icon={CalendarPlus} label={m.walkIn} />
        </button>
      ),
    });
  if (checkIn)
    shortcuts.push({
      key: "checkIn",
      shortcut: (
        <Link to="/check-ins" className={SHORTCUT}>
          <Inside hue="membership" icon={DoorOpen} label={m.checkIn} />
        </Link>
      ),
    });
  if (onSell)
    shortcuts.push({
      key: "sell",
      shortcut: (
        <button type="button" onClick={onSell} className={SHORTCUT}>
          <Inside hue="membership" icon={BadgeCheck} label={m.sell} />
        </button>
      ),
    });
  if (shortcuts.length === 0) return null;

  return (
    <nav aria-label={m.shortcuts}>
      <ul className={`grid gap-3 ${COLUMNS[shortcuts.length]}`}>
        {shortcuts.map(({ key, shortcut }) => (
          <li key={key}>{shortcut}</li>
        ))}
      </ul>
    </nav>
  );
}

function Inside({ hue, icon, label }: { hue: Hue; icon: LucideIcon; label: string }) {
  return (
    <>
      <TopicTile
        hue={hue}
        icon={icon}
        size={40}
        className="rounded-xl transition-transform duration-(--tt-dur-2) group-hover:scale-110"
      />
      <span className="sm:flex-1">{label}</span>
      <ChevronRight
        aria-hidden
        size={18}
        className="hidden text-muted transition-transform duration-(--tt-dur-2) group-hover:translate-x-0.5 sm:block"
      />
    </>
  );
}
