import { Button, Form, Popover } from "@heroui/react";
import type { Staff, Venue } from "@turftap/contract/client";
import { Pencil } from "lucide-react";
import { type FormEvent, useState } from "react";

import { IconAction } from "../../components/IconAction";
import { LoadingButton } from "../../components/LoadingButton";
import m from "../../i18n/en/staff";
import { TOUCH_SIZE } from "./roleLook";
import { whoIs } from "./staffModel";
import { useChangeStaff } from "./useManageStaff";
import type { VenueAccess } from "./venueAccess";
import { VenueAccessFields } from "./VenueAccessFields";
import { VenueChips } from "./VenueChips";

type Props = { person: Staff; canManage: boolean; venues: Venue[] | undefined };

/** SIG-06: where a person works. Owners change it for anyone but an Owner, who has every venue. */
export function StaffVenues({ person, canManage, venues }: Props) {
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(0);
  const who = whoIs(person);
  const activeCount = venues?.filter((venue) => venue.active).length ?? 0;
  // With one venue there is nothing to limit, unless they are still limited to an old one.
  const canChange = canManage && person.role !== "OWNER" && (activeCount > 1 || !person.allVenues);

  return (
    <div className="relative flex min-w-0 flex-1 items-center gap-2">
      {saved > 0 && (
        <span
          key={saved}
          aria-hidden
          className="pointer-events-none absolute -inset-1.5 rounded-xl tt-saved"
        />
      )}
      <div className="min-w-0 flex-1">
        <VenueChips access={person} venues={venues} />
      </div>
      {canChange && (
        <Popover isOpen={editing} onOpenChange={setEditing}>
          <IconAction
            icon={Pencil}
            label={m.changeVenuesFor(who)}
            hint={m.changeVenues}
            className={TOUCH_SIZE}
          />
          <Popover.Content placement="top end" className="w-[min(24rem,calc(100vw-2rem))]">
            <Popover.Dialog aria-label={m.changeVenuesFor(who)}>
              <ChangeVenuesForm
                who={who}
                person={person}
                venues={venues}
                onDone={(didSave) => {
                  setEditing(false);
                  if (didSave) setSaved((count) => count + 1);
                }}
              />
            </Popover.Dialog>
          </Popover.Content>
        </Popover>
      )}
    </div>
  );
}

type FormProps = {
  who: string;
  person: Staff;
  venues: Venue[] | undefined;
  onDone: (didSave: boolean) => void;
};

function ChangeVenuesForm({ who, person, venues, onDone }: FormProps) {
  const changeStaff = useChangeStaff();
  const [access, setAccess] = useState<VenueAccess>({
    allVenues: person.allVenues,
    venueIds: person.venueIds,
  });
  const [tried, setTried] = useState(false);
  const isValid = access.allVenues || access.venueIds.length > 0;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTried(true);
    if (!isValid) return;
    changeStaff.mutate(
      { path: { id: person.id }, body: access },
      { onSuccess: () => onDone(true) },
    );
  };

  return (
    <Form className="grid gap-4" onSubmit={submit}>
      <p className="text-base font-semibold tracking-tight">{m.whereWorks(who)}</p>
      <VenueAccessFields value={access} onChange={setAccess} venues={venues} isInvalid={tried} />
      <div className="flex gap-2">
        <LoadingButton type="submit" size="sm" isPending={changeStaff.isPending}>
          {m.save}
        </LoadingButton>
        <Button size="sm" variant="tertiary" onPress={() => onDone(false)}>
          {m.cancel}
        </Button>
      </div>
    </Form>
  );
}
