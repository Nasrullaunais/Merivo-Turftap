import type { Settings } from "../types";
import { Avatar } from "./Avatar";
import { BackIcon, CallIcon, StoreIcon, TrashIcon } from "./Icons";

interface Props {
  open: boolean;
  name: string;
  live: boolean;
  settings: Settings;
  onChange: (next: Settings) => void;
  onClose: () => void;
  onClearChat: () => void;
}

/** WhatsApp's contact info screen, which here holds the chat's settings. */
export function ContactInfo({ open, name, live, settings, onChange, onClose, onClearChat }: Props) {
  return (
    <section className={"info" + (open ? " info--open" : "")} aria-hidden={!open} inert={!open}>
      <header className="info__head">
        <button type="button" className="ibtn" aria-label="Back to chat" onClick={onClose}>
          <BackIcon />
        </button>
        <h2>Contact info</h2>
      </header>

      <div className="info__body">
        <div className="info__card info__hero">
          <Avatar name={name} size={112} />
          <h3>{name}</h3>
          <p className={"info__state" + (live ? " info__state--live" : "")}>
            {live ? "Ready to chat" : "Fill in both numbers to start"}
          </p>
        </div>

        <div className="info__card">
          <p className="info__section">Chat setup</p>
          <label className="info__row">
            <StoreIcon className="info__icon" />
            <span className="info__field">
              <input
                inputMode="numeric"
                value={settings.businessNumberId}
                placeholder="100000000000001"
                onChange={(e) => onChange({ ...settings, businessNumberId: e.target.value.trim() })}
                spellCheck={false}
              />
              <span className="info__label">Business number · its Meta id</span>
            </span>
          </label>
          <label className="info__row">
            <CallIcon className="info__icon" />
            <span className="info__field">
              <input
                type="tel"
                inputMode="tel"
                value={settings.phone}
                placeholder="+94771234567"
                onChange={(e) => onChange({ ...settings, phone: e.target.value.trim() })}
                spellCheck={false}
              />
              <span className="info__label">You · the customer's phone</span>
            </span>
          </label>
          <p className="info__note">
            The business number is the Meta id given to <code>bun run whatsapp:link</code>. It
            decides which tenant you are writing to.
          </p>
        </div>

        <div className="info__card">
          <button
            type="button"
            className="info__row info__row--danger"
            onClick={() => {
              onClearChat();
              onClose();
            }}
          >
            <TrashIcon className="info__icon" />
            <span>
              Clear chat
              <small>Empties this screen. The Assistant still remembers.</small>
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
