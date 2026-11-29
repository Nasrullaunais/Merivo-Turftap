import { Description, FieldError, Input, Label, TextField } from "@heroui/react";
import { PhoneInput } from "@turftap/contract";
import type { Customer } from "@turftap/contract/client";
import { UserCheck } from "lucide-react";

import m from "../../i18n/en/walkIns";

type Props = {
  phone: string;
  onPhoneChange: (phone: string) => void;
  typedName: string;
  onTypedNameChange: (name: string) => void;
  /** The customer this phone number belongs to; their name fills in and can't be changed here. */
  customer: Customer | undefined;
};

/** BKG-04: phone first; an existing customer's name fills in. */
export function CustomerFields({
  phone,
  onPhoneChange,
  typedName,
  onTypedNameChange,
  customer,
}: Props) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <TextField
        name="phone"
        type="tel"
        isRequired
        autoFocus
        value={phone}
        onChange={onPhoneChange}
        validate={(value) => (PhoneInput.safeParse(value).success ? null : m.phoneInvalid)}
      >
        <Label>{m.phoneLabel}</Label>
        <Input placeholder="077 123 4567" />
        <FieldError />
      </TextField>
      <TextField
        name="name"
        isRequired
        isReadOnly={customer !== undefined}
        value={customer?.name ?? typedName}
        onChange={onTypedNameChange}
      >
        <Label>{m.nameLabel}</Label>
        <Input key={customer?.id} className={customer ? "tt-hue-people tt-flash" : ""} />
        {customer && (
          <Description className="inline-flex animate-tt-pop items-center gap-1">
            <UserCheck aria-hidden size={14} />
            {m.existingCustomer}
          </Description>
        )}
        <FieldError />
      </TextField>
    </div>
  );
}
