import { Button, Spinner, Tooltip } from "@heroui/react";
import { CHECK_IN_UNDO_MINUTES } from "@turftap/contract";
import type { CheckIn } from "@turftap/contract/client";
import { DoorOpen, Undo2 } from "lucide-react";
import { type CSSProperties, useEffect, useId, useState } from "react";

import { Avatar } from "../../components/Avatar";
import { CountUp } from "../../components/CountUp";
import { Row, ROW_LINK, Rows } from "../../components/Rows";
import { EmptyLine } from "../../components/Section";
import { SkeletonRows } from "../../components/SkeletonRows";
import { usePresence } from "../../components/usePresence";
import m from "../../i18n/en/checkIns";
import { useUndoCheckIn } from "./useCheckIns";

const UNDO_MS = CHECK_IN_UNDO_MINUTES * 60 * 1000;
const RING_RADIUS = 14;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

type Props = {
  checkIns: CheckIn[] | undefined;
  timeZone: string;
  canUndo: boolean;
  /** Opens the customer at the desk; left out while the desk loads. */
  onOpen?: (checkIn: CheckIn) => void;
};

/** MEM-05: who came in today, newest on top. A mistake can be undone for a few minutes. */
export function TodayCheckIns({ checkIns, timeZone, canUndo, onOpen }: Props) {
  const count = checkIns?.length;
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="overflow-hidden tt-surface">
      <header className="relative isolate flex items-center gap-3 overflow-hidden border-b border-[var(--tt-line)] tt-glow tt-hue-membership px-4 py-3.5">
        <span aria-hidden className="tt-tile-solid size-10 rounded-xl">
          <DoorOpen size={20} />
        </span>
        <h2 id={headingId} className="text-lg font-semibold tracking-tight">
          {m.today}
        </h2>
        {count !== undefined && (
          <span
            key={count}
            aria-live="polite"
            className="ms-auto animate-tt-pop text-3xl font-semibold tracking-tight text-[var(--tt-hue)]"
          >
            <CountUp value={count} />
            <span className="sr-only"> {m.inCount(count)}</span>
          </span>
        )}
      </header>
      {!checkIns ? (
        <div className="p-3">
          <SkeletonRows label={m.loadingToday} rows={4} />
        </div>
      ) : (
        <WhoCameIn checkIns={checkIns} timeZone={timeZone} canUndo={canUndo} onOpen={onOpen} />
      )}
    </section>
  );
}

// Mounted once the list has loaded, so only check-ins made after that land as new.
function WhoCameIn({ checkIns, timeZone, canUndo, onOpen }: Props & { checkIns: CheckIn[] }) {
  const shown = usePresence(checkIns, (checkIn) => checkIn.id);
  if (checkIns.length === 0 && shown.length === 0) return <EmptyLine>{m.noneToday}</EmptyLine>;
  return (
    <Rows label={m.today}>
      {shown.map((present, index) => {
        const checkIn = present.item;
        return (
          <Row
            key={present.key}
            index={index}
            landed={present.isNew}
            leaving={present.isLeaving}
            lead={<Avatar name={checkIn.customerName} size={36} />}
            title={
              <button
                type="button"
                data-row-link
                className={`cursor-pointer text-start ${ROW_LINK}`}
                onClick={() => onOpen?.(checkIn)}
              >
                {checkIn.customerName}
              </button>
            }
            detail={<span className="truncate">{checkIn.planName}</span>}
            end={
              <>
                <time
                  dateTime={checkIn.checkedInAt}
                  className="tt-tile tt-hue-membership h-8 rounded-lg px-2 text-sm font-semibold tabular-nums"
                >
                  {m.clock(checkIn.checkedInAt, timeZone)}
                </time>
                {canUndo && <UndoButton checkIn={checkIn} />}
              </>
            }
          />
        );
      })}
    </Rows>
  );
}

/** Shows only while the undo time lasts; its ring empties as that time runs out. */
function UndoButton({ checkIn }: { checkIn: CheckIn }) {
  const undo = useUndoCheckIn();
  const madeAt = Date.parse(checkIn.checkedInAt);
  const [since] = useState(() => Date.now() - madeAt);
  const [isOpen, setOpen] = useState(since < UNDO_MS);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => setOpen(false), UNDO_MS - since);
    return () => clearTimeout(timer);
  }, [isOpen, since]);

  if (!isOpen) return null;
  const ring = {
    "--tt-ring": `${RING_LENGTH}px`,
    "--tt-for": `${UNDO_MS}ms`,
    "--tt-since": `${since}ms`,
  } as CSSProperties;
  const label = m.undo(checkIn.customerName);
  return (
    <Tooltip>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={label}
        isPending={undo.isPending}
        onPress={() => undo.mutate({ path: { id: checkIn.id } })}
        className="relative size-9 animate-tt-pop text-muted hover:bg-danger-soft hover:text-danger"
      >
        <svg
          aria-hidden
          viewBox="0 0 32 32"
          className="absolute inset-0 size-9 -rotate-90 tt-tone-watch"
        >
          <circle
            cx="16"
            cy="16"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="2"
            strokeLinecap="round"
            stroke="var(--tt-tone)"
            className="tt-drain"
            style={ring}
          />
        </svg>
        {undo.isPending ? <Spinner color="current" size="sm" /> : <Undo2 aria-hidden size={16} />}
      </Button>
      <Tooltip.Content placement="top">{m.undoShort}</Tooltip.Content>
    </Tooltip>
  );
}
