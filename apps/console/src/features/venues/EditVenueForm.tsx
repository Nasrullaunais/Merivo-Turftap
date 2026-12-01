import { Button, FieldError, Form, Input, Label, TextField } from "@heroui/react";
import { PhoneInput, phoneShown } from "@turftap/contract";
import type { Venue } from "@turftap/contract/client";
import { type FormEvent, useState } from "react";

import { LoadingButton } from "../../components/LoadingButton";
import m from "../../i18n/en/venues";
import { useChangeVenue } from "./useChangeVenue";
import { useVenues } from "./useVenues";

type Props = { venue: Venue; onDone: () => void };

/**
 * The venue's name, address and phone, as they are now; only what changed is sent.
 * Errors are worked out as people type, so fixing one never moves Save under their finger.
 */
export function EditVenueForm({ venue, onDone }: Props) {
  const changeVenue = useChangeVenue(venue.id);
  const [name, setName] = useState(venue.name);
  const [address, setAddress] = useState(venue.address);
  const [phone, setPhone] = useState(() => phoneShown(venue.phone));
  const [tries, setTries] = useState(0);
  const { data: venues } = useVenues();
  const isTaken = (venues ?? []).some(
    (other) => other.id !== venue.id && other.name.toLowerCase() === name.trim().toLowerCase(),
  );
  const nameError = isTaken ? m.flow.nameTaken : !name.trim() ? m.flow.nameMissing : undefined;
  const addressError = address.trim() ? undefined : m.flow.addressMissing;
  const typedPhone = PhoneInput.safeParse(phone);
  const phoneError = typedPhone.success ? undefined : m.phoneInvalid;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (nameError || addressError || phoneError) return setTries((count) => count + 1);
    const body = {
      ...(name !== venue.name && { name }),
      ...(address !== venue.address && { address }),
      ...(typedPhone.data !== venue.phone && { phone }),
    };
    if (Object.keys(body).length === 0) return onDone();
    changeVenue.mutate({ path: { id: venue.id }, body }, { onSuccess: onDone });
  };

  return (
    <Form validationBehavior="aria" className="grid gap-5" onSubmit={submit}>
      <div key={tries} className={`grid gap-5 ${tries ? "animate-tt-nudge" : ""}`}>
        <TextField
          name="name"
          isRequired
          autoFocus
          value={name}
          onChange={setName}
          isInvalid={isTaken || (tries > 0 && !!nameError)}
        >
          <Label>{m.nameLabel}</Label>
          <Input className="text-lg" />
          <FieldError>{nameError}</FieldError>
        </TextField>
        <TextField
          name="address"
          isRequired
          value={address}
          onChange={setAddress}
          isInvalid={tries > 0 && !!addressError}
        >
          <Label>{m.addressLabel}</Label>
          <Input />
          <FieldError>{addressError}</FieldError>
        </TextField>
        <TextField
          name="phone"
          type="tel"
          isRequired
          value={phone}
          onChange={setPhone}
          isInvalid={tries > 0 && !!phoneError}
        >
          <Label>{m.phoneLabel}</Label>
          <Input inputMode="tel" className="tabular-nums" />
          <FieldError>{phoneError}</FieldError>
        </TextField>
      </div>
      <div className="flex gap-2">
        <LoadingButton type="submit" isPending={changeVenue.isPending}>
          {m.edit.save}
        </LoadingButton>
        <Button variant="secondary" onPress={onDone}>
          {m.edit.cancel}
        </Button>
      </div>
    </Form>
  );
}
