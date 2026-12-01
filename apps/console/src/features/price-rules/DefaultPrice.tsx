import { Button, Form, Input, Label, TextField } from "@heroui/react";
import type { Money, Resource } from "@turftap/contract/client";
import { formatMoney, lkr, rupeesOf } from "@turftap/ui";
import { CircleCheck, Minus, Plus } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";

import { Collapse } from "../../components/Collapse";
import { IconAction } from "../../components/IconAction";
import { LoadingButton } from "../../components/LoadingButton";
import m from "../../i18n/en/prices";
import { stepPrice } from "./priceMap";
import { useChangeDefaultPrice } from "./useChangePriceRules";

const WHOLE_RUPEES = /^[1-9]\d*$/;

type Props = {
  resource: Resource;
  canChange: boolean;
  /** A price being picked but not saved yet: the week map shows it at once. */
  onDraft: (price?: Money) => void;
};

/** VEN-05: the price of every slot no Price Rule covers, nudged with − and + or typed. */
export function DefaultPrice({ resource, canChange, onDraft }: Props) {
  const saved = String(rupeesOf(resource.price));
  const [rupees, setRupees] = useState(saved);
  // A price saved elsewhere replaces the one shown, unless someone is changing it here.
  const [base, setBase] = useState(saved);
  if (base !== saved) {
    setBase(saved);
    if (rupees === base) setRupees(saved);
  }
  const change = useChangeDefaultPrice(resource.id);
  const isValid = WHOLE_RUPEES.test(rupees);
  const isChanged = rupees !== saved;
  // The saved tick shows until the price is touched again.
  const [justSaved, setJustSaved] = useState(0);

  useEffect(() => {
    onDraft(isChanged && isValid ? lkr(Number(rupees)) : undefined);
  }, [isChanged, isValid, rupees, onDraft]);
  useEffect(() => () => onDraft(undefined), [onDraft]);

  const edit = (value: string) => {
    setRupees(value);
    setJustSaved(0);
  };
  const nudge = (direction: 1 | -1) =>
    edit(String(stepPrice(isValid ? Number(rupees) : Number(saved), direction)));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isChanged || !isValid) return;
    change.mutate(
      { path: { id: resource.id }, body: { price: lkr(Number(rupees)) } },
      { onSuccess: () => setJustSaved(Date.now()) },
    );
  };

  if (!canChange)
    return (
      <div className="grid gap-0.5">
        <span className="text-xs text-muted">{m.defaultPriceTitle}</span>
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-2xl font-semibold tracking-tight tabular-nums">
            {formatMoney(resource.price)}
          </span>
          <span className="text-sm text-muted">{m.perSlotOf(resource.slotMinutes)}</span>
        </span>
      </div>
    );

  return (
    <Form onSubmit={submit} className="flex flex-wrap items-end gap-x-4 gap-y-3">
      <TextField
        name="price"
        value={rupees}
        onChange={edit}
        isInvalid={!isValid}
        className="grid gap-1.5"
      >
        <Label className="text-xs font-normal text-muted">{m.defaultPriceLabel}</Label>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div
            key={justSaved}
            className={`inline-flex h-12 items-center gap-0.5 rounded-full border p-1 transition-[background-color,border-color,box-shadow] duration-(--tt-dur-2) focus-within:ring-2 focus-within:ring-focus ${isChanged ? "border-[color-mix(in_oklab,var(--tt-tone-watch)_50%,transparent)] bg-[color-mix(in_oklab,var(--tt-tone-watch)_10%,var(--tt-field))]" : "border-[var(--tt-line)] bg-[var(--tt-field)]"} ${justSaved ? "tt-saved" : ""}`}
          >
            <IconAction
              icon={Minus}
              label={m.lower}
              hint={m.lowerHint}
              onPress={() => nudge(-1)}
              className="size-10 rounded-full bg-[var(--tt-panel)] shadow-[var(--tt-shadow-card)]"
            />
            <span aria-hidden className="ps-2 text-sm font-medium text-muted">
              LKR
            </span>
            <Input
              inputMode="numeric"
              className="h-10 w-24 border-0 bg-transparent px-1 text-center text-2xl font-semibold tracking-tight tabular-nums shadow-none outline-none hover:bg-transparent focus:bg-transparent focus:ring-0 data-focus-visible:ring-0"
            />
            <IconAction
              icon={Plus}
              label={m.higher}
              hint={m.higherHint}
              onPress={() => nudge(1)}
              className="size-10 rounded-full bg-[var(--tt-panel)] shadow-[var(--tt-shadow-card)]"
            />
          </div>
          <span className={`text-sm ${isValid ? "text-muted" : "text-danger"}`}>
            {isValid ? m.perSlotOf(resource.slotMinutes) : m.priceInvalid}
          </span>
        </div>
      </TextField>
      <div className="min-w-0">
        <Collapse isOpen={isChanged}>
          <div className="flex items-center gap-2 p-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium tt-tone-watch tt-tone-text">
              <span className="tt-dot" />
              {m.notSaved}
            </span>
            <LoadingButton type="submit" size="sm" isPending={change.isPending}>
              {m.saveDefaultPrice}
            </LoadingButton>
            <Button size="sm" variant="ghost" onPress={() => edit(saved)}>
              {m.cancel}
            </Button>
          </div>
        </Collapse>
        {!!justSaved && !isChanged && (
          <p
            role="status"
            className="inline-flex animate-tt-pop items-center gap-1.5 text-sm font-medium"
          >
            <CircleCheck aria-hidden size={16} className="tt-tone-good tt-tone-text" />
            {m.saved}
          </p>
        )}
      </div>
    </Form>
  );
}
