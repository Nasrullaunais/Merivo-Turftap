import { Button, FieldError, Form, Input, Label, TextField } from "@heroui/react";
import { PhoneInput } from "@turftap/contract";
import type { Venue } from "@turftap/contract/client";
import { ApiError } from "@turftap/ui";
import { ArrowRight, Clock, MapPin, Phone, Type } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";

import { LoadingButton } from "../../components/LoadingButton";
import { HUE_CLASS, sweepIndex } from "../../components/look";
import { type FlowStep, StepFlow } from "../../components/StepFlow";
import m from "../../i18n/en/venues";
import { HoursEditor } from "./HoursEditor";
import { useAddVenue } from "./useAddVenue";
import { useOpeningHours } from "./useOpeningHours";
import { hoursGroups } from "./venueModel";

type Step = "name" | "where" | "hours";

const NAME_TAKEN = "tt_ven_002";

type Props = {
  /** The venues already there: their names are taken, their address, phone and hours can be copied. */
  venues: Venue[];
  onAdded: (venue: Venue) => void;
};

/** VEN-01, one question at a time: the name, where it is, then its hours dragged into place. */
export function AddVenueFlow({ venues, onAdded }: Props) {
  const addVenue = useAddVenue();
  const hours = useOpeningHours();
  const [step, setStep] = useState<Step>("name");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [done, setDone] = useState<Set<Step>>(new Set());
  // Steps someone tried to leave with something missing: their errors show from then on.
  const [tried, setTried] = useState<Set<Step>>(new Set());
  // A name the API turned down because another venue took it meanwhile.
  const [refused, setRefused] = useState<string>();

  const finish = (key: Step, next: Step) => {
    setDone((current) => new Set(current).add(key));
    setStep(next);
  };
  const tryStep = (key: Step) => setTried((current) => new Set(current).add(key));
  const sameName = (other: string) => other.toLowerCase() === name.trim().toLowerCase();
  const isTaken = venues.some((venue) => sameName(venue.name)) || (!!refused && sameName(refused));
  const nameError = isTaken ? m.flow.nameTaken : !name.trim() ? m.flow.nameMissing : undefined;
  const addressError = address.trim() ? undefined : m.flow.addressMissing;
  const phoneError = PhoneInput.safeParse(phone).success ? undefined : m.phoneInvalid;

  const submit = () =>
    addVenue.mutate(
      { body: { name, address, phone, openingHours: hours.openingHours } },
      {
        onSuccess: (reply) => onAdded(reply.data),
        onError: (error) => {
          if (!(error instanceof ApiError) || error.code !== NAME_TAKEN) return;
          setRefused(name);
          setStep("name");
        },
      },
    );

  const others = venues.filter((venue) => venue.active);
  const groups = hoursGroups(hours.openingHours);
  const steps: FlowStep<Step>[] = [
    {
      key: "name",
      title: m.flow.steps.name,
      answer: done.has("name") ? { id: name, icon: Type, label: name } : undefined,
      body: () => (
        <NextForm
          isValid={!nameError}
          onTried={() => tryStep("name")}
          onNext={() => finish("name", done.has("where") ? "hours" : "where")}
        >
          <TextField
            name="name"
            isRequired
            autoFocus
            value={name}
            onChange={setName}
            isInvalid={isTaken || (tried.has("name") && !!nameError)}
          >
            <Label>{m.nameLabel}</Label>
            <Input className="text-lg" />
            <FieldError>{nameError}</FieldError>
          </TextField>
        </NextForm>
      ),
    },
    {
      key: "where",
      title: m.flow.steps.where,
      answer: done.has("where") ? { id: address, icon: MapPin, label: address } : undefined,
      body: () => (
        <NextForm
          isValid={!addressError && !phoneError}
          onTried={() => tryStep("where")}
          onNext={() => finish("where", "hours")}
        >
          <TextField
            name="address"
            isRequired
            autoFocus
            value={address}
            onChange={setAddress}
            isInvalid={tried.has("where") && !!addressError}
          >
            <Label>{m.addressLabel}</Label>
            <Input />
            <FieldError>{addressError}</FieldError>
          </TextField>
          <div className="grid gap-2">
            <TextField
              name="phone"
              type="tel"
              isRequired
              value={phone}
              onChange={setPhone}
              isInvalid={tried.has("where") && !!phoneError}
            >
              <Label>{m.phoneLabel}</Label>
              <Input placeholder="011 234 5678" inputMode="tel" className="tabular-nums" />
              <FieldError>{phoneError}</FieldError>
            </TextField>
            <Suggestions
              icon={Phone}
              values={others.map((venue) => venue.phone)}
              picked={phone}
              onPick={setPhone}
            />
          </div>
        </NextForm>
      ),
    },
    {
      key: "hours",
      title: m.flow.steps.hours,
      answer:
        done.has("where") && groups.length > 0 && step !== "hours"
          ? {
              id: JSON.stringify(groups),
              icon: Clock,
              label: m.dayRange(groups[0]!.from, groups[0]!.to),
            }
          : undefined,
      body: () => (
        <div className="grid gap-5">
          <HoursEditor
            hours={hours}
            copies={others
              .filter((venue) => venue.openingHours.length > 0)
              .map(({ name: venueName, openingHours }) => ({ name: venueName, openingHours }))}
          />
          <LoadingButton
            isPending={addVenue.isPending}
            isDisabled={hours.openingHours.length === 0}
            onPress={submit}
            className="justify-self-start"
          >
            {m.submit}
          </LoadingButton>
        </div>
      ),
    },
  ];

  return (
    <StepFlow
      steps={steps}
      current={step}
      onGo={setStep}
      answersLabel={m.flow.answers}
      changeLabel={m.flow.change}
    />
  );
}

type NextFormProps = {
  isValid: boolean;
  /** Next was pressed with something missing: the step starts showing its errors. */
  onTried: () => void;
  onNext: () => void;
  children: ReactNode;
};

/**
 * A step's fields with a Next button; Enter in a field moves on too. Errors are worked out by
 * the step and update as people type, so fixing one never moves the button under their finger.
 */
function NextForm({ isValid, onTried, onNext, children }: NextFormProps) {
  const form = useRef<HTMLFormElement>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (tries) form.current?.querySelector<HTMLInputElement>("[aria-invalid=true]")?.focus();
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
      <Button type="submit" className="justify-self-start">
        {m.flow.next}
        <ArrowRight aria-hidden size={16} />
      </Button>
    </Form>
  );
}

/** Values another venue already uses, one press to fill the field: most venues share them. */
function Suggestions({
  icon: Icon,
  values,
  picked,
  onPick,
}: {
  icon: typeof MapPin;
  values: string[];
  picked: string;
  onPick: (value: string) => void;
}) {
  const unique = [...new Set(values)];
  if (unique.length === 0) return null;
  return (
    <div role="group" aria-label={m.flow.sameAs} className="flex flex-wrap gap-1.5 tt-sweep">
      {unique.map((value, index) => (
        <button
          key={value}
          type="button"
          style={sweepIndex(index)}
          aria-pressed={value === picked}
          onClick={() => onPick(value)}
          className={`inline-flex h-8 max-w-full cursor-pointer items-center gap-1.5 rounded-full border border-[var(--tt-line)] bg-[var(--tt-panel)] px-3 text-xs font-medium outline-none tt-t1 ${HUE_CLASS.place} hover:border-accent hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97] aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-soft-foreground`}
        >
          <Icon aria-hidden size={13} className="shrink-0 text-[var(--tt-hue)]" />
          <span className="truncate tabular-nums">{value}</span>
        </button>
      ))}
    </div>
  );
}
