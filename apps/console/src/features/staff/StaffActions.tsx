import { AlertDialog, Button, ListBox, Select, Spinner } from "@heroui/react";
import { LoadingButton } from "@turftap/ui";
import { STAFF_ROLES, type StaffRole } from "@turftap/contract";
import type { Staff } from "@turftap/contract/client";
import { ChevronsUpDown, Crown, Info, UserX } from "lucide-react";
import { useState } from "react";

import { IconAction } from "../../components/IconAction";
import m from "../../i18n/en/staff";
import tenants from "../../i18n/en/tenants";
import { ROLE_ICONS } from "../../components/roleLook";
import { ReachStrip } from "./RoleReach";
import { whoIs } from "./staffModel";
import { useChangeStaff, useRemoveStaff } from "./useManageStaff";

/** The only Owner can't be made anything else (SIG-04); kept stable so the picker doesn't reset. */
const NOT_OWNER = STAFF_ROLES.filter((role) => role !== "OWNER");
const NONE: StaffRole[] = [];

const ROLE_BLOCK =
  "relative flex w-full min-w-0 items-center gap-3 rounded-xl p-2 pe-3 text-start outline-none";

/** The role as a tile, its name and what it is for; the same look read-only and as the picker. */
function RoleFace({ role }: { role: StaffRole }) {
  const Icon = ROLE_ICONS[role];
  return (
    <>
      <span
        key={role}
        aria-hidden
        className="size-10 animate-tt-pop tt-tile-solid tt-hue-people transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) group-hover:-rotate-6"
      >
        <Icon size={18} />
      </span>
      <span key={`${role}-name`} className="grid min-w-0 flex-1 animate-tt-fade">
        <span className="truncate font-semibold">{tenants.roles[role]}</span>
        <span className="truncate text-xs text-muted">{m.roleFor[role]}</span>
      </span>
    </>
  );
}

export function RoleBlock({ role }: { role: StaffRole }) {
  return (
    <div className={`${ROLE_BLOCK} ps-0`}>
      <RoleFace role={role} />
    </div>
  );
}

type PickerProps = { person: Staff; isMe: boolean; isOnlyOwner: boolean };

/** SIG-04: the Owner changes a role in two presses. The only Owner can't pick another role. */
export function RolePicker({ person, isMe, isOnlyOwner }: PickerProps) {
  const changeRole = useChangeStaff();
  const [saved, setSaved] = useState(0);
  const [asking, setAsking] = useState<StaffRole>();
  const save = (role: StaffRole) =>
    changeRole.mutateAsync(
      { path: { id: person.id }, body: { role } },
      { onSuccess: () => setSaved((count) => count + 1) },
    );
  const pick = (role: StaffRole) => {
    if (role === person.role) return;
    // An Owner who makes themselves something else loses this page's controls, so they confirm.
    if (isMe && person.role === "OWNER") setAsking(role);
    // A refusal is shown by the query client's toast, so the pick needs nothing from the reply.
    else void save(role).catch(() => undefined);
  };

  return (
    <>
      <Select
        aria-label={m.changeRoleFor(whoIs(person))}
        value={person.role}
        isDisabled={changeRole.isPending}
        disabledKeys={isOnlyOwner ? NOT_OWNER : NONE}
        onChange={(role) => pick(role as StaffRole)}
        className="w-full"
      >
        <Select.Trigger
          className={`group ${ROLE_BLOCK} h-auto cursor-pointer border border-[var(--tt-line)] bg-[var(--tt-panel)] shadow-none transition-[background-color,border-color,scale] duration-(--tt-dur-1) hover:border-[color-mix(in_oklab,var(--tt-hue-people)_40%,transparent)] hover:bg-[color-mix(in_oklab,var(--tt-hue-people)_5%,var(--tt-panel))] data-[pressed]:scale-[0.985] data-[focus-visible]:ring-2 data-[focus-visible]:ring-focus`}
        >
          <RoleFace role={person.role} />
          {changeRole.isPending ? (
            <Spinner size="sm" color="current" className="shrink-0 text-muted" />
          ) : (
            <ChevronsUpDown
              aria-hidden
              size={16}
              className="shrink-0 text-muted transition-colors group-hover:text-foreground"
            />
          )}
          <Select.Value className="sr-only" />
          {saved > 0 && (
            <span
              key={saved}
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-xl tt-saved"
            />
          )}
        </Select.Trigger>
        <Select.Popover className="w-[min(22rem,calc(100vw-2rem))]">
          <ListBox className="gap-1 p-1">
            {STAFF_ROLES.map((role) => (
              <RoleOption key={role} role={role} />
            ))}
          </ListBox>
          {isOnlyOwner && (
            <p className="flex gap-2 border-t border-[var(--tt-line)] px-3 py-2.5 text-xs text-muted">
              <Info aria-hidden size={14} className="mt-px shrink-0" />
              {m.lastOwner}
            </p>
          )}
        </Select.Popover>
      </Select>
      <BecomeDialog
        role={asking}
        onKeep={() => setAsking(undefined)}
        onConfirm={() => {
          setAsking(undefined);
          return asking && save(asking);
        }}
      />
    </>
  );
}

function RoleOption({ role }: { role: StaffRole }) {
  const Icon = ROLE_ICONS[role];
  return (
    <ListBox.Item
      id={role}
      textValue={tenants.roles[role]}
      className="group items-start gap-3 rounded-xl p-2.5 data-[disabled]:opacity-45 data-[selected]:bg-accent-soft/60"
    >
      <span aria-hidden className="size-9 tt-tile-solid tt-hue-people">
        <Icon size={17} />
      </span>
      <span className="grid min-w-0 flex-1 gap-1.5">
        <span className="grid">
          <span className="font-semibold">{tenants.roles[role]}</span>
          <span className="text-xs text-muted">{m.roleFor[role]}</span>
        </span>
        <ReachStrip role={role} size={18} />
      </span>
      <ListBox.ItemIndicator className="mt-2.5 text-accent" />
    </ListBox.Item>
  );
}

type BecomeProps = { role: StaffRole | undefined; onKeep: () => void; onConfirm: () => unknown };

function BecomeDialog({ role, onKeep, onConfirm }: BecomeProps) {
  // Keeps the last role while the dialog closes, so its words don't change on the way out.
  const [shown, setShown] = useState(role);
  if (role && role !== shown) setShown(role);
  const name = shown ? tenants.roles[shown] : "";
  return (
    <AlertDialog.Backdrop isOpen={!!role} onOpenChange={(isOpen) => !isOpen && onKeep()}>
      <AlertDialog.Container>
        <AlertDialog.Dialog>
          <AlertDialog.Header>
            <AlertDialog.Icon status="warning" />
            <AlertDialog.Heading>{m.becomeTitle(name)}</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body>{m.becomeHint}</AlertDialog.Body>
          <AlertDialog.Footer>
            <Button variant="tertiary" onPress={onKeep}>
              <Crown aria-hidden size={16} />
              {m.stayOwner}
            </Button>
            <LoadingButton variant="danger" onPress={onConfirm}>
              {m.become(name)}
            </LoadingButton>
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}

type RemoveProps = { person: Staff; isMe: boolean; isOnlyOwner: boolean; tenantName: string };

/** SIG-04: asks first. The only Owner is told why they can't go, instead of a refusal later. */
export function RemoveStaff({ person, isMe, isOnlyOwner, tenantName }: RemoveProps) {
  const removeStaff = useRemoveStaff();
  const who = whoIs(person);
  return (
    <AlertDialog>
      <IconAction
        danger
        icon={UserX}
        label={m.removeFor(who)}
        hint={m.remove}
        isPending={removeStaff.isPending}
      />
      <AlertDialog.Backdrop>
        <AlertDialog.Container>
          <AlertDialog.Dialog>
            {isOnlyOwner ? (
              <>
                <AlertDialog.Header>
                  <AlertDialog.Icon status="accent" />
                  <AlertDialog.Heading>{m.onlyOwnerTitle(who)}</AlertDialog.Heading>
                </AlertDialog.Header>
                <AlertDialog.Body>{m.lastOwner}</AlertDialog.Body>
                <AlertDialog.Footer>
                  <Button slot="close">{m.gotIt}</Button>
                </AlertDialog.Footer>
              </>
            ) : (
              <>
                <AlertDialog.Header>
                  <AlertDialog.Icon status="danger" />
                  <AlertDialog.Heading>
                    {isMe ? m.removeYourself : m.removeTitle(who)}
                  </AlertDialog.Heading>
                </AlertDialog.Header>
                <AlertDialog.Body>
                  {isMe ? m.removeYourselfHint(tenantName) : m.removeHint}
                </AlertDialog.Body>
                <AlertDialog.Footer>
                  <Button slot="close" variant="tertiary">
                    {m.keep}
                  </Button>
                  <LoadingButton
                    slot="close"
                    variant="danger"
                    onPress={() => removeStaff.mutateAsync({ path: { id: person.id } })}
                  >
                    {m.remove}
                  </LoadingButton>
                </AlertDialog.Footer>
              </>
            )}
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}
