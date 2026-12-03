import { FieldError, Form, Input, Label, TextField } from "@heroui/react";
import { PhoneInput } from "@turftap/contract";
import { ArrowRight, FlaskConical, Smartphone } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";

import m from "../../i18n/en/signIn";
import { signInForTesting } from "../../lib/auth/session";
import { StepCard } from "./StepCard";

/** Until Auth0 is connected (T42) this is the test sign-in: no code, just the number. */
export function PhoneStep() {
  const [phone, setPhone] = useState("");
  // After a first try the error follows the typing, so it is gone before Continue is pressed.
  const [tried, setTried] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const parsed = PhoneInput.safeParse(phone);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (parsed.success) return signInForTesting(parsed.data);
    setTried(true);
    field.current?.focus();
  };

  return (
    <StepCard icon={Smartphone} title={m.phone.title} body={m.phone.body}>
      <Form className="grid gap-5" validationBehavior="aria" onSubmit={submit}>
        <TextField
          type="tel"
          isRequired
          value={phone}
          onChange={setPhone}
          isInvalid={tried && !parsed.success}
          className="grid gap-2"
        >
          <Label className="text-sm font-semibold text-white/85">{m.phone.label}</Label>
          <Input
            ref={field}
            autoFocus
            autoComplete="tel"
            inputMode="tel"
            placeholder="077 123 4567"
            className="tt-big-field tracking-[0.04em] tabular-nums"
          />
          <FieldError className="animate-tt-nudge text-sm font-semibold text-[#ffb4a8]">
            {m.phone.invalid}
          </FieldError>
        </TextField>
        <button type="submit" className="tt-volt-button w-full text-lg">
          {m.phone.submit}
          <ArrowRight size={20} aria-hidden />
        </button>
        <p className="flex items-start gap-2 text-xs text-pretty text-white/70">
          <FlaskConical aria-hidden size={14} className="mt-px shrink-0 text-volt" />
          {m.phone.testOnly}
        </p>
      </Form>
    </StepCard>
  );
}
