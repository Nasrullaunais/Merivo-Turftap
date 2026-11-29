import { Button, FieldError, Input, Label, TextField } from "@heroui/react";
import { phoneShown } from "@turftap/contract";
import { ArrowLeft, BadgeCheck, History, Search, UserPlus, X } from "lucide-react";
import { useState } from "react";

import { Avatar } from "../../components/Avatar";
import { sweepIndex } from "../../components/look";
import { SmoothHeight } from "../../components/SmoothHeight";
import m from "../../i18n/en/walkIns";
import { useCustomerSearch } from "../../lib/customers/useCustomerSearch";
import { useRecentCustomers } from "../../lib/customers/useRecentCustomers";
import type { useCustomerPick, Who } from "./useCustomerPick";

const MIN_SEARCH_LENGTH = 3;

const CHOICE =
  "flex w-full cursor-pointer items-center gap-3 rounded-xl border border-[var(--tt-line)] bg-[var(--tt-panel)] px-3 py-2 text-start outline-none select-none tt-t1 hover:border-accent hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.99]";

type Props = {
  pick: ReturnType<typeof useCustomerPick>;
  /** Someone was picked with one press, so a step can move straight on. */
  onChoose?: (who: Who) => void;
};

/**
 * BKG-04: who it's for, with as little typing as possible: a recent customer in one press,
 * a few letters of a name or phone number to find anyone else, or New customer for someone new.
 */
export function CustomerPicker({ pick, onChoose }: Props) {
  const choose = (who: Who) => {
    pick.choose(who);
    onChoose?.(who);
  };
  if (pick.picked)
    return (
      <Picked who={pick.picked} isAlreadyCustomer={pick.isAlreadyCustomer} onClear={pick.clear} />
    );
  if (pick.isAdding) return <AddCustomer pick={pick} />;
  return (
    <div className="grid gap-3">
      <div className="flex items-end gap-2">
        <TextField
          name="customer"
          autoFocus
          value={pick.typed}
          onChange={pick.setTyped}
          className="min-w-0 flex-1"
        >
          <Label>{m.whoLabel}</Label>
          <div className="relative">
            <Search
              aria-hidden
              size={16}
              className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <Input placeholder={m.whoPlaceholder} className="w-full ps-9" />
          </div>
        </TextField>
        <Button
          variant="secondary"
          aria-label={m.newCustomerButton}
          onPress={pick.startAdding}
          className="shrink-0"
        >
          <UserPlus aria-hidden size={16} />
          <span aria-hidden className="sm:hidden">
            {m.newShort}
          </span>
          <span aria-hidden className="max-sm:hidden">
            {m.newCustomerButton}
          </span>
        </Button>
      </div>
      <SmoothHeight>
        {pick.isNew ? (
          <NameForNumber phone={pick.typed} name={pick.newName} onNameChange={pick.setNewName} />
        ) : pick.typed.trim().length >= MIN_SEARCH_LENGTH ? (
          <Matches
            typed={pick.typed}
            isPhone={pick.isPhone}
            onChoose={choose}
            onAdd={pick.startAdding}
          />
        ) : (
          <Recent onChoose={choose} />
        )}
      </SmoothHeight>
    </div>
  );
}

function Picked({
  who,
  isAlreadyCustomer,
  onClear,
}: {
  who: Who;
  isAlreadyCustomer: boolean;
  onClear: () => void;
}) {
  return (
    <div className="flex animate-tt-pop items-center gap-3 rounded-2xl bg-accent-soft p-3 text-accent-soft-foreground">
      <Avatar name={who.name} size={40} />
      <p className="grid min-w-0 flex-1">
        <span className="truncate font-semibold">{who.name}</span>
        <span className="text-sm tabular-nums opacity-80">{phoneShown(who.phone)}</span>
        {isAlreadyCustomer && (
          <span className="mt-1 inline-flex animate-tt-fade items-center gap-1 text-xs font-medium">
            <BadgeCheck aria-hidden size={14} />
            {m.alreadyCustomer}
          </span>
        )}
      </p>
      <Button variant="ghost" size="sm" onPress={onClear} className="shrink-0">
        <X aria-hidden size={16} />
        {m.someoneElse}
      </Button>
    </div>
  );
}

function Recent({ onChoose }: { onChoose: (who: Who) => void }) {
  const { data: recent } = useRecentCustomers();
  if (!recent?.length) return <p className="text-sm text-muted">{m.whoHint}</p>;
  return (
    <div role="group" aria-label={m.recent} className="grid gap-2">
      <p aria-hidden className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
        <History size={14} />
        {m.recent}
      </p>
      <ul className="flex flex-wrap gap-2 tt-sweep">
        {recent.map((customer, index) => (
          <li key={customer.id} style={sweepIndex(index)}>
            <button
              type="button"
              onClick={() => onChoose({ phone: customer.phone, name: customer.name })}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[var(--tt-line)] bg-[var(--tt-panel)] ps-1 pe-3.5 text-sm font-medium outline-none select-none tt-t1 hover:-translate-y-0.5 hover:border-accent hover:bg-accent-soft hover:shadow-[var(--tt-shadow-card)] focus-visible:ring-2 focus-visible:ring-focus active:translate-y-0 active:scale-[0.97]"
            >
              <Avatar name={customer.name} size={30} />
              {customer.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Matches({
  typed,
  isPhone,
  onChoose,
  onAdd,
}: {
  typed: string;
  isPhone: boolean;
  onChoose: (who: Who) => void;
  onAdd: () => void;
}) {
  const { customers, isSearching } = useCustomerSearch(typed);
  if (!customers || (customers.length === 0 && (isSearching || isPhone)))
    return <p className="text-sm text-muted">{m.searching}</p>;
  if (customers.length === 0) {
    const isNumber = /\d/.test(typed);
    return (
      <div className="grid animate-tt-fade gap-2">
        <p className="text-sm text-muted">{isNumber ? m.noMatchNumber : m.noMatch}</p>
        <button type="button" onClick={onAdd} className={CHOICE}>
          <PeopleTile />
          <span className="text-sm font-semibold text-foreground">
            {isNumber ? m.addNumber : m.addNamed(typed.trim())}
          </span>
        </button>
      </div>
    );
  }
  return (
    <ul aria-label={m.matches} className="grid gap-2 tt-sweep">
      {customers.map((customer, index) => (
        <li key={customer.id} style={sweepIndex(index)}>
          <button
            type="button"
            onClick={() => onChoose({ phone: customer.phone, name: customer.name })}
            className={CHOICE}
          >
            <Avatar name={customer.name} size={32} />
            <span className="grid min-w-0">
              <span className="truncate text-sm font-semibold">{customer.name}</span>
              <span className="text-xs text-muted tabular-nums">{phoneShown(customer.phone)}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** A whole number typed into the search that nobody has yet only needs a name. */
function NameForNumber({
  phone,
  name,
  onNameChange,
}: {
  phone: string;
  name: string;
  onNameChange: (name: string) => void;
}) {
  return (
    <div className="grid animate-tt-rise gap-3 rounded-2xl border border-dashed border-[var(--tt-line)] p-3">
      <p className="flex items-center gap-2 text-sm font-medium">
        <PeopleTile />
        {m.newCustomer(phoneShown(phone))}
      </p>
      <TextField name="name" isRequired autoFocus value={name} onChange={onNameChange}>
        <Label>{m.nameLabel}</Label>
        <Input />
      </TextField>
    </div>
  );
}

/** New customer: their phone number first, then their name once the number is whole and new. */
function AddCustomer({ pick }: { pick: Props["pick"] }) {
  const [hadName] = useState(pick.newName !== "");
  const [isPhoneLeft, setPhoneLeft] = useState(false);
  const isPartPhone = pick.newPhone.trim() !== "" && !pick.isPhone;
  return (
    <div className="grid animate-tt-rise gap-3 rounded-2xl border border-dashed border-[var(--tt-line)] p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold whitespace-nowrap text-foreground">
          <PeopleTile />
          {m.newCustomerButton}
        </p>
        <Button variant="ghost" size="sm" onPress={pick.stopAdding} className="shrink-0">
          <ArrowLeft aria-hidden size={16} />
          {m.searchInstead}
        </Button>
      </div>
      <TextField
        name="phone"
        type="tel"
        isRequired
        autoFocus={!pick.isPhone}
        value={pick.newPhone}
        onChange={(phone) => {
          pick.setNewPhone(phone);
          setPhoneLeft(false);
        }}
        onBlur={() => setPhoneLeft(true)}
        isInvalid={isPhoneLeft && isPartPhone}
      >
        <Label>{m.phoneLabel}</Label>
        <Input placeholder={m.phonePlaceholder} inputMode="tel" className="tabular-nums" />
        <FieldError>{m.phoneUnfinished}</FieldError>
      </TextField>
      <SmoothHeight>
        {pick.isNew || hadName ? (
          <TextField
            name="name"
            isRequired
            autoFocus={!hadName}
            value={pick.newName}
            onChange={pick.setNewName}
            className="animate-tt-rise"
          >
            <Label>{m.nameLabel}</Label>
            <Input />
          </TextField>
        ) : (
          pick.isPhone && <p className="text-sm text-muted">{m.searching}</p>
        )}
      </SmoothHeight>
    </div>
  );
}

function PeopleTile() {
  return (
    <span className="tt-tile-solid tt-hue-people size-8 rounded-[10px]">
      <UserPlus aria-hidden size={16} />
    </span>
  );
}
