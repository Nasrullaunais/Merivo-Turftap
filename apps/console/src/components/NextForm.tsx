import { Button, Form } from "@heroui/react";
import { ArrowRight } from "lucide-react";
import {
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

import m from "../i18n/en/shell";

const TYPED_INPUT = "input:not([type=radio],[type=checkbox],[type=button],[type=submit])";

type Props = {
  isValid: boolean;
  /** Next was pressed with something missing: the step starts showing its errors. */
  onTried: () => void;
  onNext: () => void;
  /** Beside Next, such as Cancel. */
  after?: ReactNode;
  children: ReactNode;
};

/**
 * A step's fields with a Next button; Enter in a field moves on too. Errors are worked out by
 * the step and update as people type, so fixing one never moves the button under their finger.
 */
export function NextForm({ isValid, onTried, onNext, after, children }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!tries) return;
    // A group of pills is marked invalid as a whole; its first pill takes the focus.
    const invalid = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    (invalid?.matches("input") ? invalid : invalid?.querySelector("input"))?.focus();
  }, [tries]);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isValid) return onNext();
    onTried();
    setTries((count) => count + 1);
  };
  // The browser's own Enter clicks Next with no pointer, which React Aria takes for a screen
  // reader and so holds back the next step's field focus; submitting here keeps it a key press.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const isTyping = event.target instanceof HTMLInputElement && event.target.matches(TYPED_INPUT);
    if (event.key !== "Enter" || event.defaultPrevented || event.nativeEvent.isComposing) return;
    if (!isTyping) return;
    event.preventDefault();
    form.current?.requestSubmit();
  };
  return (
    <Form ref={form} validationBehavior="aria" className="grid gap-5" onSubmit={submit}>
      <div
        key={tries}
        className={`grid gap-5 ${tries ? "animate-tt-nudge" : ""}`}
        onKeyDown={onKeyDown}
      >
        {children}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit">
          {m.next}
          <ArrowRight aria-hidden size={16} />
        </Button>
        {after}
      </div>
    </Form>
  );
}
