import { Button, Form } from "@heroui/react";
import { ArrowRight } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";

import m from "../../i18n/en/venues";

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
  return (
    <Form ref={form} validationBehavior="aria" className="grid gap-5" onSubmit={submit}>
      <div key={tries} className={`grid gap-5 ${tries ? "animate-tt-nudge" : ""}`}>
        {children}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit">
          {m.flow.next}
          <ArrowRight aria-hidden size={16} />
        </Button>
        {after}
      </div>
    </Form>
  );
}
