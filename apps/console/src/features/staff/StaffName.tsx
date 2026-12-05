import { Button, Input, TextField } from "@heroui/react";
import { phoneShown, StaffName as NameRule } from "@turftap/contract";
import type { Staff } from "@turftap/contract/client";
import { Check, Pencil, Phone, Plus, X } from "lucide-react";
import { type KeyboardEvent, useState } from "react";

import { IconAction } from "../../components/IconAction";
import m from "../../i18n/en/staff";
import { whoIs } from "./staffModel";
import { useChangeStaff } from "./useManageStaff";

type Props = { person: Staff; isMe: boolean; canRename: boolean };

/** The card's name and phone. SIG-04, D-102: the Owner names or renames someone in place. */
export function StaffName({ person, isMe, canRename }: Props) {
  const rename = useChangeStaff();
  const [typed, setTyped] = useState<string>();
  const [saved, setSaved] = useState(0);
  const who = whoIs(person);
  const isValid = typed !== undefined && NameRule.safeParse(typed).success;

  const stop = () => {
    setTyped(undefined);
    rename.reset();
  };
  const save = () => {
    if (!isValid) return;
    if (typed.trim() === person.name) return stop();
    return rename.mutateAsync(
      { path: { id: person.id }, body: { name: typed } },
      {
        onSuccess: () => {
          setTyped(undefined);
          setSaved((count) => count + 1);
        },
      },
    );
  };
  const onKeyDown = (event: KeyboardEvent) => {
    // A refusal is shown by the query client's toast, so Enter needs nothing from the reply.
    if (event.key === "Enter") void save()?.catch(() => undefined);
    if (event.key === "Escape") stop();
  };

  if (typed !== undefined) {
    return (
      <div className="flex min-w-0 flex-1 animate-tt-fade items-center gap-1">
        <TextField
          aria-label={m.nameFor(who)}
          autoFocus
          value={typed}
          onChange={setTyped}
          onKeyDown={onKeyDown}
          isInvalid={!isValid}
          isDisabled={rename.isPending}
          className="min-w-0 flex-1"
        >
          <Input placeholder="Nadeesha Perera" onFocus={(event) => event.target.select()} />
        </TextField>
        <IconAction
          icon={Check}
          label={m.save}
          hint={m.save}
          isDisabled={!isValid}
          onPress={save}
          className="text-success hover:bg-success-soft hover:text-success"
        />
        <IconAction icon={X} label={m.stopRenaming} hint={m.stopRenaming} onPress={stop} />
      </div>
    );
  }

  return (
    <div className="relative grid min-w-0 flex-1 gap-0.5 pt-0.5">
      {saved > 0 && (
        <span
          key={saved}
          aria-hidden
          className="pointer-events-none absolute -inset-1.5 rounded-xl tt-saved"
        />
      )}
      <div className="group flex min-w-0 items-center gap-2">
        <h3 className="flex min-w-0 items-center gap-2">
          <span
            key={who}
            title={who}
            className="line-clamp-2 animate-tt-fade text-lg leading-snug font-semibold tracking-tight break-words tabular-nums"
          >
            {who}
          </span>
          {isMe && (
            <span className="inline-flex h-5 shrink-0 items-center rounded-full bg-accent-soft px-2 text-xs font-semibold text-accent-soft-foreground">
              {m.you}
            </span>
          )}
        </h3>
        {canRename && person.name && (
          <IconAction
            icon={Pencil}
            label={m.renameFor(who)}
            hint={m.rename}
            onPress={() => setTyped(person.name ?? "")}
            className="-my-1 shrink-0 opacity-60 group-hover:opacity-100 focus-visible:opacity-100"
          />
        )}
      </div>
      {person.name ? (
        <a
          href={`tel:${person.phone}`}
          className="inline-flex items-center gap-1.5 justify-self-start rounded-md text-sm text-muted tabular-nums outline-none tt-t1 hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus"
        >
          <Phone aria-hidden size={13} />
          {phoneShown(person.phone)}
        </a>
      ) : canRename ? (
        <Button
          size="sm"
          variant="ghost"
          aria-label={m.addNameFor(who)}
          onPress={() => setTyped("")}
          className="h-7 justify-self-start rounded-full border border-dashed border-[color-mix(in_oklab,var(--tt-hue-people)_45%,transparent)] px-2.5 text-sm text-[color-mix(in_oklab,var(--tt-hue-people)_80%,var(--foreground))] hover:bg-[color-mix(in_oklab,var(--tt-hue-people)_8%,transparent)] pointer-coarse:h-9"
        >
          <Plus aria-hidden size={14} />
          {m.addName}
        </Button>
      ) : (
        <span className="text-sm text-muted">{m.noName}</span>
      )}
    </div>
  );
}
