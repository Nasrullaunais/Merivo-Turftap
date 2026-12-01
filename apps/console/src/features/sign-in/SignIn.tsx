import { Button, Spinner, Tooltip } from "@heroui/react";
import { phoneShown } from "@turftap/contract";
import { ArrowLeft, ArrowRight, CircleAlert, History, Plus, Smartphone, X } from "lucide-react";
import { useState } from "react";

import { Avatar } from "../../components/Avatar";
import { sweepIndex } from "../../components/look";
import { SmoothHeight } from "../../components/SmoothHeight";
import { usePresence } from "../../components/usePresence";
import m from "../../i18n/en/signIn";
import { forgetPerson, type KnownPerson, knownPeople } from "../../lib/auth/knownPeople";
import { TestSignInForm } from "./TestSignInForm";
import { useTestSignIn } from "./useTestSignIn";

/**
 * SIG-01: someone who signed in on this device before is one press away; anyone else types
 * their number. The two swap in place, so the panel never jumps.
 */
export function SignIn() {
  const { signIn, signingIn, problem } = useTestSignIn();
  const [people, setPeople] = useState(knownPeople);
  const [typing, setTyping] = useState(false);
  const showPeople = people.length > 0 && !typing;

  return (
    <SmoothHeight>
      {showPeople ? (
        <KnownPeople
          people={people}
          signingIn={signingIn}
          onPick={(phone) => void signIn(phone)}
          onForget={(phone) => setPeople(forgetPerson(phone))}
          onAnother={() => setTyping(true)}
        />
      ) : (
        <div className={people.length > 0 ? "grid animate-tt-from-next gap-4" : "grid"}>
          {people.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onPress={() => setTyping(false)}
              className="-ms-2 justify-self-start"
            >
              <ArrowLeft aria-hidden size={16} />
              {m.backToKnown}
            </Button>
          )}
          <TestSignInForm
            onSignIn={(phone) => void signIn(phone)}
            isSigningIn={signingIn !== undefined}
          />
        </div>
      )}
      {problem && (
        <p
          role="alert"
          className="mt-4 flex animate-tt-rise items-start gap-2 text-sm tt-tone-bad tt-tone-text"
        >
          <CircleAlert aria-hidden size={16} className="mt-0.5 shrink-0" />
          {m.problem[problem]}
        </p>
      )}
    </SmoothHeight>
  );
}

type KnownProps = {
  people: KnownPerson[];
  signingIn: string | undefined;
  onPick: (phone: string) => void;
  onForget: (phone: string) => void;
  onAnother: () => void;
};

function KnownPeople({ people, signingIn, onPick, onForget, onAnother }: KnownProps) {
  const shown = usePresence(people, (person) => person.phone);
  return (
    <div className="grid gap-3">
      <p aria-hidden className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
        <History size={14} />
        {m.knownLabel}
      </p>
      <ul aria-label={m.knownLabel} className="grid gap-2.5 tt-sweep">
        {shown.map(({ item: person, key, isLeaving }, index) => {
          const who = person.name ?? phoneShown(person.phone);
          const busy = signingIn === person.phone;
          return (
            <li
              key={key}
              style={sweepIndex(index)}
              className={`flex items-center gap-1.5 ${isLeaving ? "tt-leaving" : ""}`}
            >
              <button
                type="button"
                aria-label={m.signInAs(who)}
                disabled={signingIn !== undefined}
                onClick={() => onPick(person.phone)}
                className={`group flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-2xl border p-3 text-start shadow-[var(--tt-shadow-card)] outline-none select-none transition-[translate,scale,box-shadow,background-color,border-color,opacity] duration-(--tt-dur-2) ease-(--tt-ease) hover:-translate-y-0.5 hover:border-[var(--tt-line-strong)] hover:shadow-[var(--tt-shadow-raised)] focus-visible:ring-2 focus-visible:ring-focus active:translate-y-0 active:scale-[0.98] disabled:cursor-default disabled:hover:translate-y-0 ${busy ? "border-accent bg-accent-soft" : "border-[var(--tt-line)] bg-[var(--tt-panel)]"} ${signingIn !== undefined && !busy ? "opacity-50" : ""}`}
              >
                {person.name ? (
                  <Avatar name={person.name} size={44} />
                ) : (
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--tt-field)] text-muted">
                    <Smartphone aria-hidden size={20} />
                  </span>
                )}
                <span className="grid min-w-0 flex-1">
                  <span className="line-clamp-2 font-semibold break-words">{who}</span>
                  {person.name && (
                    <span className="text-sm text-muted tabular-nums">
                      {phoneShown(person.phone)}
                    </span>
                  )}
                </span>
                <span
                  aria-hidden
                  className={`grid size-9 shrink-0 place-items-center rounded-full tt-t1 ${busy ? "bg-accent text-accent-foreground" : "bg-[var(--tt-field)] text-muted group-hover:bg-accent group-hover:text-accent-foreground"}`}
                >
                  {busy ? (
                    <Spinner color="current" size="sm" />
                  ) : (
                    <ArrowRight
                      size={18}
                      className="transition-transform duration-(--tt-dur-2) ease-(--tt-ease) group-hover:translate-x-0.5"
                    />
                  )}
                </span>
              </button>
              <Tooltip>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label={m.forgetWho(who)}
                  isDisabled={signingIn !== undefined}
                  onPress={() => onForget(person.phone)}
                  className="size-10 min-w-10 shrink-0 rounded-full text-muted hover:bg-danger-soft hover:text-danger pointer-coarse:size-11"
                >
                  <X aria-hidden size={16} />
                </Button>
                <Tooltip.Content placement="top">{m.forget}</Tooltip.Content>
              </Tooltip>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={onAnother}
        disabled={signingIn !== undefined}
        className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--tt-line-strong)] text-sm font-medium text-muted outline-none tt-t1 hover:border-accent hover:bg-accent-soft hover:text-accent-soft-foreground focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.99]"
      >
        <Plus aria-hidden size={16} />
        {m.anotherNumber}
      </button>
    </div>
  );
}
