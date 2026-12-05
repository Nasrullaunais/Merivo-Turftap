import { useEffect, useRef, useState } from "react";

import { Avatar } from "./Avatar";
import { CallIcon, MoreIcon, VideoIcon } from "./Icons";

interface Props {
  name: string;
  live: boolean;
  typing: boolean;
  onOpenInfo: () => void;
  onClearChat: () => void;
  onUnsupported: (what: string) => void;
}

export function Header({ name, live, typing, onOpenInfo, onClearChat, onUnsupported }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      if (e instanceof PointerEvent && menuRef.current?.contains(e.target as Node)) return;
      setMenuOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menuOpen]);

  const pick = (action: () => void) => () => {
    setMenuOpen(false);
    action();
  };

  const status = typing ? "typing…" : live ? "online" : "tap here to set up this chat";

  return (
    <header className="head">
      <button type="button" className="head__who" onClick={onOpenInfo}>
        <Avatar name={name} size={40} />
        <span className="head__text">
          <span className="head__name">{name}</span>
          <span
            key={status}
            className={"head__status" + (typing ? " head__status--typing" : "")}
            aria-live="polite"
          >
            {status}
          </span>
        </span>
      </button>

      <div className="head__actions">
        <button
          type="button"
          className="ibtn"
          aria-label="Video call"
          onClick={() => onUnsupported("Video calls")}
        >
          <VideoIcon />
        </button>
        <button
          type="button"
          className="ibtn"
          aria-label="Voice call"
          onClick={() => onUnsupported("Voice calls")}
        >
          <CallIcon />
        </button>
        <div className="menu" ref={menuRef}>
          <button
            type="button"
            className={"ibtn" + (menuOpen ? " ibtn--on" : "")}
            aria-label="More options"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <MoreIcon />
          </button>
          <div className={"menu__list" + (menuOpen ? " menu__list--open" : "")} role="menu">
            <button
              type="button"
              role="menuitem"
              tabIndex={menuOpen ? 0 : -1}
              onClick={pick(onOpenInfo)}
            >
              Contact info
            </button>
            <button
              type="button"
              role="menuitem"
              tabIndex={menuOpen ? 0 : -1}
              onClick={pick(onClearChat)}
            >
              Clear chat
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
