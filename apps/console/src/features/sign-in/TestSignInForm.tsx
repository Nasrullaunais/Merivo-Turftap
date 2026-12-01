import { FieldError, Form, Input, Label, TextField } from "@heroui/react";
import { PhoneInput } from "@turftap/contract";
import { ArrowRight, CircleCheck, FlaskConical, Smartphone } from "lucide-react";
import { type FormEvent, useState } from "react";

import { LoadingButton } from "../../components/LoadingButton";
import m from "../../i18n/en/signIn";

const PHONE_FIELD = "phone";

type Props = { onSignIn: (phone: string) => void; isSigningIn: boolean };

/** Until Auth0 is connected (T42) this is the test sign-in: no Login Code, just the number. */
export function TestSignInForm({ onSignIn, isSigningIn }: Props) {
  const [typed, setTyped] = useState("");
  const [shaking, setShaking] = useState(false);
  const isWhole = PhoneInput.safeParse(typed).success;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const phone = PhoneInput.safeParse(new FormData(event.currentTarget).get(PHONE_FIELD));
    if (phone.success) onSignIn(phone.data);
  };

  return (
    <Form className="grid gap-4" onSubmit={submit}>
      <div className={shaking ? "animate-tt-nudge" : ""} onAnimationEnd={() => setShaking(false)}>
        <TextField
          name={PHONE_FIELD}
          type="tel"
          value={typed}
          onChange={setTyped}
          validate={(value) => (PhoneInput.safeParse(value).success ? null : m.phoneInvalid)}
        >
          <Label>{m.phoneLabel}</Label>
          <div className="relative">
            <Smartphone
              aria-hidden
              size={20}
              className={`pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 tt-t1 ${isWhole ? "text-accent" : "text-muted"}`}
            />
            <Input
              autoFocus
              autoComplete="tel"
              inputMode="tel"
              placeholder="077 123 4567"
              className="h-14 w-full ps-11 pe-11 text-lg tracking-wide tabular-nums"
            />
            {isWhole && (
              <CircleCheck
                role="img"
                aria-label={m.phoneReady}
                size={20}
                className="absolute end-3.5 top-1/2 -translate-y-1/2 animate-tt-pop tt-tone-good tt-tone-text"
              />
            )}
          </div>
          <FieldError />
        </TextField>
      </div>
      <LoadingButton
        type="submit"
        size="lg"
        fullWidth
        isPending={isSigningIn}
        onPress={() => setShaking(!isWhole)}
        className="group h-12"
      >
        <span className="inline-flex items-center gap-2">
          {m.submit}
          <ArrowRight
            aria-hidden
            size={18}
            className="transition-transform duration-(--tt-dur-2) ease-(--tt-ease) group-hover:translate-x-1"
          />
        </span>
      </LoadingButton>
      <p className="flex gap-2 rounded-xl bg-[color-mix(in_oklab,var(--tt-tone)_10%,transparent)] px-3 py-2.5 text-xs tt-tone-watch tt-tone-text">
        <FlaskConical aria-hidden size={14} className="mt-px shrink-0" />
        {m.testOnly}
      </p>
    </Form>
  );
}
