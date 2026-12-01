import { useEffect, useRef, useState } from "react";

import { AttachIcon, CameraIcon, EmojiIcon, KeyboardIcon, MicIcon, SendIcon } from "./Icons";

const MAX_INPUT_HEIGHT_PX = 120;
const EMOJIS = [
  "😀",
  "😂",
  "😊",
  "😍",
  "🥰",
  "😎",
  "🤔",
  "😅",
  "😢",
  "😡",
  "🙏",
  "👍",
  "👎",
  "👌",
  "👏",
  "🙌",
  "💪",
  "🤝",
  "👋",
  "✌️",
  "❤️",
  "🔥",
  "🎉",
  "✅",
  "❌",
  "⏰",
  "📅",
  "💸",
  "🧾",
  "⚽",
  "🏸",
  "🏏",
];

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  /** A photo or file to send, with the typed text as its caption. */
  onAttach: (file: File) => void;
  onUnsupported: (what: string) => void;
}

export function Composer({ value, onChange, onSend, onAttach, onUnsupported }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, MAX_INPUT_HEIGHT_PX) + "px";
  }, [value]);

  const canSend = value.trim() !== "";

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) onSend();
    }
  };

  const insertEmoji = (emoji: string) => {
    const el = ref.current;
    const at = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? at;
    onChange(value.slice(0, at) + emoji + value.slice(end));
    requestAnimationFrame(() => el?.setSelectionRange(at + emoji.length, at + emoji.length));
  };

  const pickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) onAttach(file);
  };

  return (
    <footer className="composer">
      <input ref={fileRef} type="file" hidden onChange={pickFile} />
      <input
        ref={photoRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={pickFile}
      />
      <div className="composer__row">
        <div className="pill">
          <button
            type="button"
            className="pill__btn"
            aria-label={emojiOpen ? "Show keyboard" : "Emoji"}
            aria-expanded={emojiOpen}
            onClick={() => {
              setEmojiOpen((open) => !open);
              ref.current?.focus();
            }}
          >
            <span key={String(emojiOpen)} className="swap">
              {emojiOpen ? <KeyboardIcon /> : <EmojiIcon />}
            </span>
          </button>
          <textarea
            ref={ref}
            className="pill__input"
            rows={1}
            value={value}
            placeholder="Message"
            aria-label="Message"
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKey}
          />
          <button
            type="button"
            className="pill__btn"
            aria-label="Send a file"
            title="Send a file; the text you typed goes as its caption"
            onClick={() => fileRef.current?.click()}
          >
            <AttachIcon />
          </button>
          <button
            type="button"
            className={"pill__btn pill__camera" + (canSend ? " pill__camera--hidden" : "")}
            aria-label="Send a photo"
            tabIndex={canSend ? -1 : 0}
            onClick={() => photoRef.current?.click()}
          >
            <CameraIcon />
          </button>
        </div>
        <button
          type="button"
          className="round"
          aria-label={canSend ? "Send" : "Voice message"}
          onClick={() => {
            if (canSend) return onSend();
            onUnsupported("Voice messages");
            ref.current?.focus();
          }}
        >
          <span key={String(canSend)} className="swap">
            {canSend ? <SendIcon /> : <MicIcon />}
          </span>
        </button>
      </div>
      <div className={"emoji" + (emojiOpen ? " emoji--open" : "")} inert={!emojiOpen}>
        <div className="emoji__grid">
          {EMOJIS.map((emoji) => (
            <button key={emoji} type="button" onClick={() => insertEmoji(emoji)}>
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </footer>
  );
}
