import { Button, buttonVariants } from "@heroui/react";
import { phoneShown, type StaffRole } from "@turftap/contract";
import { Check, Copy, MessageCircle, Send, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";

import { TONE_CLASS } from "../../components/look";
import m from "../../i18n/en/staff";
import tenants from "../../i18n/en/tenants";

const COPIED_SHOWN_MS = 2000;

type Props = {
  person: { phone: string; role: StaffRole };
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
  const message = m.signInMessage(tenantName, role, window.location.origin);
  const whatsAppLink = `https://wa.me/${person.phone.slice("+".length)}?text=${encodeURIComponent(message)}`;
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_SHOWN_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    await navigator.clipboard.writeText(message);
    setCopied(true);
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
              {m.added(phone, role)}
            </p>
            <p className="text-sm text-muted">{m.tellThem}</p>
          </div>
        </div>
      )}

      <figure className="grid gap-2 rounded-2xl bg-[var(--tt-field)] p-4">
        <figcaption className="flex items-center gap-1.5 text-xs font-medium text-muted">
          <MessageCircle aria-hidden size={13} />
          {m.whatsAppTo(phone)}
        </figcaption>
        <blockquote
          className={`max-w-md animate-tt-pop justify-self-start rounded-2xl rounded-tl-md px-3.5 py-2.5 text-sm leading-relaxed shadow-[var(--tt-shadow-card)] [animation-delay:150ms] tt-bubble ${TONE_CLASS.good}`}
        >
          {message}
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
        {!onAddAnother && (
          <Button variant="tertiary" onPress={onDone} className="ms-auto">
            {m.done}
          </Button>
        )}
      </div>

      {onAddAnother && (
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--tt-line)] pt-4">
          <Button variant="ghost" onPress={onAddAnother}>
            <UserPlus aria-hidden size={16} />
            {m.addAnother}
          </Button>
          <Button variant="tertiary" onPress={onDone} className="ms-auto">
            {m.done}
          </Button>
        </div>
      )}
    </div>
  );
}
