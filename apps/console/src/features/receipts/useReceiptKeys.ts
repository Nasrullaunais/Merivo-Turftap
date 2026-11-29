import { useEffect, useRef } from "react";

/** Fields, lists and dialogs keep their own keys; the queue only listens when none has focus. */
const BUSY_PLACES =
  "input, textarea, select, [contenteditable], [role=listbox], [role=dialog], [role=menu]";

/** Keys by name ("a", "ArrowDown"); a missing action leaves its key alone. */
export type KeyActions = Record<string, (() => void) | undefined>;

/** The queue's keys: A accepts, R rejects, ← and → move, 1 to 6 pick a reason, Escape goes back. */
export function useReceiptKeys(actions: KeyActions, isOn = true) {
  const latest = useRef(actions);
  useEffect(() => {
    latest.current = actions;
  });

  useEffect(() => {
    if (!isOn) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      const target = event.target instanceof Element ? event.target : null;
      // Escape still works from the typed reason, to step back out of it.
      if (event.key !== "Escape" && target?.closest(BUSY_PLACES)) return;
      if (target?.closest("[role=dialog]")) return;
      const act = latest.current[event.key.length === 1 ? event.key.toLowerCase() : event.key];
      if (!act) return;
      event.preventDefault();
      act();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOn]);
}
