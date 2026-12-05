import { Button, buttonVariants } from "@heroui/react";
import { phoneShown, type StaffRole } from "@turftap/contract";
import { Check, CheckCheck, Copy, MessageCircle, Send, UserPlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { TONE_CLASS } from "../../components/look";
import m from "../../i18n/en/staff";
import tenants from "../../i18n/en/tenants";
import { StaffFace } from "./StaffFace";
import { whoIs } from "./staffModel";

const COPIED_SHOWN_MS = 2000;

type Props = {
  person: { phone: string; name: string | null; role: StaffRole };
  tenantName: string;
  /** True right after adding them: the window says so, with a tick. */
  isNew: boolean;
  onAddAnother?: () => void;
  onDone: () => void;
};

/** SIG-03 (D-51): the Owner sends the sign-in link from their own WhatsApp, not TurfTap's number. */
export function TellThem({ person, tenantName, isNew, onAddAnother, onDone }: Props) {
  const role = tenants.roles[person.role];
  const phone = phoneShown(person.phone);
  const message = m.signInMessage(person.name, tenantName, role, window.location.origin);
  const whatsAppLink = `https://wa.me/${person.phone.slice("+".length)}?text=${encodeURIComponent(message)}`;
  const [copied, setCopied] = useState(false);
  // Where the clipboard is shut (an address without https), the message is selected to copy by hand.
  const [selected, setSelected] = useState(false);
  const bubble = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_SHOWN_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      if (bubble.current) window.getSelection()?.selectAllChildren(bubble.current);
      setSelected(true);
    }
  };

  return (
    <div className="grid animate-tt-rise gap-5">
      {isNew && (
        <div className={`flex items-center gap-3.5 ${TONE_CLASS.good}`}>
          <span className="relative grid size-11 shrink-0 place-items-center">
            <span
              aria-hidden
              className="absolute inset-0 rounded-full bg-[var(--tt-tone)] tt-ripple"
            />
            <span className="relative grid size-11 animate-tt-pop place-items-center rounded-full bg-[var(--tt-tone)] text-white">
              <Check aria-hidden size={22} strokeWidth={3} />
            </span>
          </span>
          <div className="grid min-w-0 gap-0.5">
            <p role="status" className="font-semibold">
              {m.added(whoIs(person), role)}
            </p>
            <p className="text-sm text-muted">{m.tellThem}</p>
          </div>
        </div>
      )}

      <figure className="grid overflow-hidden rounded-2xl border border-[var(--tt-line)] bg-[var(--tt-field)]">
        <figcaption className="flex items-center gap-2.5 border-b border-[var(--tt-line)] bg-[var(--tt-panel)] px-3.5 py-2.5">
          <StaffFace name={person.name} size={32} />
          <span className="grid min-w-0 flex-1">
            <span className="truncate text-sm font-semibold">{whoIs(person)}</span>
            <span className="text-xs text-muted">
              {person.name ? m.whatsAppTo(phone) : m.whatsApp}
            </span>
          </span>
          <MessageCircle aria-hidden size={18} className={`tt-tone-text ${TONE_CLASS.good}`} />
        </figcaption>
        {/* The Owner sends it, so it sits on the right like any message they send. */}
        <blockquote
          className={`m-3.5 ms-10 grid max-w-md animate-tt-pop justify-self-end rounded-2xl rounded-tr-md px-3.5 pt-2.5 pb-1.5 text-sm leading-relaxed shadow-[var(--tt-shadow-card)] [animation-delay:150ms] tt-bubble ${TONE_CLASS.good}`}
        >
          <p ref={bubble}>{message}</p>
          <CheckCheck aria-hidden size={15} className="justify-self-end tt-tone-text opacity-70" />
        </blockquote>
      </figure>

      <div className="flex flex-wrap items-center gap-2">
        <a
          href={whatsAppLink}
          target="_blank"
          rel="noreferrer"
          className={`${buttonVariants({ variant: "primary" })} shadow-[0_6px_14px_-6px_var(--accent)]`}
        >
          <Send aria-hidden size={16} />
          {m.sendOnWhatsApp}
        </a>
        <Button variant="secondary" onPress={copy}>
          {copied ? (
            <Check aria-hidden size={16} className="animate-tt-pop tt-tone-good tt-tone-text" />
          ) : (
            <Copy aria-hidden size={16} />
          )}
          <span className="grid">
            <span
              aria-hidden={copied}
              className={`col-start-1 row-start-1 tt-t1 ${copied ? "opacity-0" : ""}`}
            >
              {m.copyMessage}
            </span>
            <span
              aria-hidden={!copied}
              className={`col-start-1 row-start-1 tt-t1 ${copied ? "" : "opacity-0"}`}
            >
              {m.copied}
            </span>
          </span>
        </Button>
      </div>
      {selected && !copied && (
        <p role="status" className="-mt-3 animate-tt-rise text-sm text-muted">
          {m.copyByHand}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--tt-line)] pt-4">
        {onAddAnother && (
          <Button variant="ghost" onPress={onAddAnother}>
            <UserPlus aria-hidden size={16} />
            {m.addAnother}
          </Button>
        )}
        <Button variant="tertiary" onPress={onDone} className="ms-auto">
          {m.done}
        </Button>
      </div>
    </div>
  );
}
