import { FieldError, Form, Input, Label, TextField } from "@heroui/react";
import { CustomerName, phoneShown } from "@turftap/contract";
import { PlainLoadingButton } from "@turftap/ui";
import { ArrowRight, Smartphone, UserRound } from "lucide-react";
import { useRef } from "react";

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
  const form = useRef<HTMLFormElement>(null);

  const submit = () => {
    const name = CustomerName.safeParse(new FormData(form.current!).get(NAME_FIELD));
    if (name.success) return save.mutateAsync({ body: { phone, name: name.data } });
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
      <Form ref={form} className="grid gap-5">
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
        <PlainLoadingButton
          type="submit"
          onPress={submit}
          icon={ArrowRight}
          iconAt="end"
          className="tt-volt-button w-full text-lg"
        >
          {m.name.submit}
        </PlainLoadingButton>
      </Form>
    </StepCard>
  );
}
