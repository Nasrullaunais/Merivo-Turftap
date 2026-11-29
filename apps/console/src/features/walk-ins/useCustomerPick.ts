import { PhoneInput } from "@turftap/contract";
import { useState } from "react";

import { useCustomerByPhone } from "../../lib/customers/useCustomerByPhone";

/** Who the booking is for; a new customer is made from this when the booking is saved. */
export type Who = { phone: string; name: string };

/** What the picker holds, kept by the form around it so the form knows who is picked. */
export function useCustomerPick() {
  const [typed, setTyped] = useState("");
  const [chosen, setChosen] = useState<Who>();
  const [newName, setNewName] = useState("");
  const isPhone = PhoneInput.safeParse(typed).success;
  const byPhone = useCustomerByPhone(typed);
  // A whole phone number that belongs to someone picks them, as at the check-in desk.
  const found = byPhone.data && { phone: byPhone.data.phone, name: byPhone.data.name };
  const picked = chosen ?? found;
  const isNew = isPhone && byPhone.isSuccess && byPhone.data === undefined;
  const who: Who | undefined =
    picked ?? (isNew && newName.trim() ? { phone: typed, name: newName.trim() } : undefined);
  return {
    typed,
    setTyped,
    isPhone,
    isNew,
    picked,
    choose: setChosen,
    newName,
    setNewName,
    clear: () => {
      setChosen(undefined);
      setTyped("");
      setNewName("");
    },
    who,
  };
}
