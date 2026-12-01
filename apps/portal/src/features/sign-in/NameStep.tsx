import { FieldError, Form, Input, Label, Spinner, TextField } from "@heroui/react";
import { CustomerName, phoneShown } from "@turftap/contract";
import { ArrowRight, Smartphone, UserRound } from "lucide-react";
import type { FormEvent } from "react";

import m from "../../i18n/en/signIn";
import { signOut } from "../../lib/auth/session";
import { StepCard } from "./StepCard";
import { useSaveMyName } from "./useSaveMyName";

const NAME_FIELD = "name";

type Props = {
  phone: string;
  /** Already known from elsewhere, such as staff work at another venue: offered, not forced. */
  knownName: string | null;
};

/** POR-03: asked once per tenant, the first time this phone signs in here. */
export function NameStep({ phone, knownName }: Props) {
  const save = useSaveMyName();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = CustomerName.safeParse(new FormData(event.currentTarget).get(NAME_FIELD));
    if (name.success) save.mutate({ body: { phone, name: name.data } });
  };

  return (
    <StepCard icon={UserRound} title={m.name.title} body={m.name.body}>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/8 py-1.5 pr-1.5 pl-3.5 ring-1 ring-white/15">
        <span className="inline-flex items-center gap-2 font-semibold text-white tabular-nums">
          <Smartphone size={16} aria-hidden className="text-volt" />
          {phoneShown(phone)}
        </span>
        <button
          type="button"
          onClick={signOut}
          className="tt-t1 rounded-xl px-3 py-2 text-sm font-semibold text-white/85 hover:bg-white/12 hover:text-white focus-visible:outline-2 focus-visible:outline-volt active:scale-[0.97]"
        >
          {m.name.otherNumber}
        </button>
      </div>
      <Form className="grid gap-5" onSubmit={submit}>
        <TextField
          name={NAME_FIELD}
          isRequired
          defaultValue={knownName ?? ""}
          className="grid gap-2"
          validate={(value) => (CustomerName.safeParse(value).success ? null : m.name.invalid)}
        >
          <Label className="text-sm font-semibold text-white/85">{m.name.label}</Label>
          <Input autoFocus autoComplete="name" className="tt-big-field" />
          <FieldError className="animate-tt-nudge text-sm font-semibold text-[#ffb4a8]" />
        </TextField>
        <button
          type="submit"
          disabled={save.isPending}
          aria-busy={save.isPending}
          className="tt-volt-button w-full text-lg"
        >
          {m.name.submit}
          {save.isPending ? (
            <Spinner color="current" size="sm" />
          ) : (
            <ArrowRight size={20} aria-hidden />
          )}
        </button>
      </Form>
    </StepCard>
  );
}
