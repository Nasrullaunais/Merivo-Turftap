import type { HistoryEntry } from "@turftap/contract/client";
import { ChevronDown, History } from "lucide-react";
import { useId, useState } from "react";

import m from "../i18n/en/history";
import { type RecordWithHistory, useRecordHistory } from "../lib/history/useRecordHistory";
import { Collapse } from "./Collapse";
import { HistoryTimeline } from "./HistoryTimeline";
import { SkeletonRows } from "./SkeletonRows";

type Props = {
  record: RecordWithHistory;
  timeZone: string;
  /** Folded by default where the record's own details come first. */
  defaultOpen?: boolean;
};

/** HIS-02: a record's History, under a heading that folds it open with its count. */
export function RecordHistory({ record, timeZone, defaultOpen = false }: Props) {
  const [isOpen, setOpen] = useState(defaultOpen);
  // Rows mount on the first opening, so they rise in where they can be seen.
  const [wasOpened, setWasOpened] = useState(defaultOpen);
  const { data: entries } = useRecordHistory(record);
  const panelId = useId();
  return (
    <section aria-label={m.title} className="grid">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => {
          setOpen((open) => !open);
          setWasOpened(true);
        }}
        className="group -mx-2 flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm font-semibold outline-none tt-t1 hover:bg-[var(--tt-hover)] focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.99]"
      >
        <History aria-hidden size={16} className="text-muted" />
        {m.title}
        {!!entries?.length && (
          <span key={entries.length} className="animate-tt-pop font-medium text-muted tabular-nums">
            {entries.length}
          </span>
        )}
        <ChevronDown
          aria-hidden
          size={16}
          className={`ms-auto text-muted transition-transform duration-(--tt-dur-3) ease-(--tt-ease) ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      <Collapse isOpen={isOpen} id={panelId}>
        <div className="pt-2">{wasOpened && <Entries entries={entries} timeZone={timeZone} />}</div>
      </Collapse>
    </section>
  );
}

function Entries({ entries, timeZone }: { entries: HistoryEntry[] | undefined; timeZone: string }) {
  if (!entries) return <SkeletonRows label={m.loading} rows={2} />;
  if (entries.length === 0) return <p className="py-2 text-sm text-muted">{m.none}</p>;
  return <HistoryTimeline label={m.title} entries={entries} timeZoneOf={() => timeZone} />;
}
