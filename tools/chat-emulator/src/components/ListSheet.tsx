import { useEffect, useState } from "react";

import type { Choice, Choices } from "../types";
import { CloseIcon, SendIcon } from "./Icons";

interface Props {
  /** The list being shown; undefined while the sheet is closed. */
  choices?: Choices;
  onPick: (choices: Choices, choice: Choice) => void;
  onClose: () => void;
}

/** WhatsApp's list sheet: pick one row, then send it. */
export function ListSheet({ choices, onPick, onClose }: Props) {
  const [picked, setPicked] = useState<Choice>();
  // Keeps the rows on screen while the sheet slides away.
  const [shown, setShown] = useState(choices);
  const open = choices !== undefined;
  if (choices && choices !== shown) {
    setShown(choices);
    setPicked(undefined);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div className={"sheet" + (open ? " sheet--open" : "")} aria-hidden={!open} inert={!open}>
      <button type="button" className="sheet__backdrop" aria-label="Close" onClick={onClose} />
      <div className="sheet__panel" role="dialog" aria-label={shown?.listButton ?? "Options"}>
        <span className="sheet__grip" aria-hidden="true" />
        <header className="sheet__head">
          <button type="button" className="ibtn" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
          <h2>{shown?.listButton ?? "View options"}</h2>
        </header>
        <ul className="sheet__rows">
          {shown?.options.map((option) => (
            <li key={option.id}>
              <label className="sheet__row">
                <span>{option.title}</span>
                <input
                  type="radio"
                  name="list-choice"
                  checked={picked?.id === option.id}
                  onChange={() => setPicked(option)}
                />
                <span className="radio" aria-hidden="true" />
              </label>
            </li>
          ))}
        </ul>
        <footer className="sheet__foot">
          <span className="sheet__hint">{picked ? picked.title : "Tap an item to select it"}</span>
          <button
            type="button"
            className={"fab" + (picked ? " fab--shown" : "")}
            aria-label="Send"
            disabled={!picked}
            onClick={() => shown && picked && onPick(shown, picked)}
          >
            <SendIcon />
          </button>
        </footer>
      </div>
    </div>
  );
}
