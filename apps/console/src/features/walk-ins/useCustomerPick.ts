import { PhoneInput } from "@turftap/contract";
import { useState } from "react";

import { useCustomerByPhone } from "../../lib/customers/useCustomerByPhone";

/** Who the booking is for; a new customer is made from this when the booking is saved. */
export type Who = { phone: string; name: string };

/** What the picker holds, kept by the form around it so the form knows who is picked. */
export function useCustomerPick() {
  const [typed, setTyped] = useState("");
  const [chosen, setChosen] = useState<Who>();
  const [isAdding, setAdding] = useState(false);
  const [newPhone, setNewPhone] = useState("");
  const [newName, setNewName] = useState("");
  const phone = isAdding ? newPhone : typed;
  const isPhone = PhoneInput.safeParse(phone).success;
  const byPhone = useCustomerByPhone(phone);
  // A whole phone number that belongs to someone picks them, as at the check-in desk.
  const found = byPhone.data && { phone: byPhone.data.phone, name: byPhone.data.name };
  const picked = chosen ?? found;
  const isNew = isPhone && byPhone.isSuccess && byPhone.data === undefined;
  const who: Who | undefined =
    picked ?? (isNew && newName.trim() ? { phone, name: newName.trim() } : undefined);
  return {
    typed,
    setTyped,
    isPhone,
    isNew,
    picked,
    /** The number typed while adding belonged to someone already, so they were picked. */
    isAlreadyCustomer: isAdding && !chosen && found !== undefined,
    choose: setChosen,
    isAdding,
    newPhone,
    setNewPhone,
    newName,
    setNewName,
    /** Carries over what was searched: digits start the phone number, letters the name. */
    startAdding: () => {
      if (/\d/.test(typed)) setNewPhone(typed.trim());
      else setNewName(typed.trim());
      setAdding(true);
    },
    stopAdding: () => {
      setAdding(false);
      setNewPhone("");
      setNewName("");
    },
    clear: () => {
      setChosen(undefined);
      setTyped("");
      setAdding(false);
      setNewPhone("");
      setNewName("");
    },
    who,
  };
}
