import { Button, Form, Popover } from "@heroui/react";
import type { Resource } from "@turftap/contract/client";
import { Globe, Pencil } from "lucide-react";
import { type FormEvent, useState } from "react";

import { LoadingButton } from "../../components/LoadingButton";
import dates from "../../i18n/en/dates";
import m from "../../i18n/en/resources";
import { LongestOnlineTrack } from "./LongestOnlineTrack";
import { useChangeResource } from "./useChangeResources";

const PILL = "tt-pill h-7 px-3 text-[0.8rem] tt-tone-off";

type Props = { resource: Resource; canChange: boolean };

/** D-104: the Longest online booking on the resource's page; those who may edit it press to change. */
export function LongestOnlinePill({ resource, canChange }: Props) {
  const [isOpen, setOpen] = useState(false);
  const [saved, setSaved] = useState(0);
  const label = m.longest.pill(dates.length(resource.longestOnlineMinutes));

  if (!canChange)
    return (
      <span className={`${PILL} animate-tt-pop [animation-delay:120ms]`}>
        <Globe aria-hidden size={14} />
        {label}
      </span>
    );

  return (
    <span className="relative inline-flex animate-tt-pop [animation-delay:120ms]">
      {saved > 0 && (
        <span
          key={saved}
          aria-hidden
          className="pointer-events-none absolute -inset-1 rounded-full tt-saved"
        />
      )}
      <Popover isOpen={isOpen} onOpenChange={setOpen}>
        <Popover.Trigger
          className={`${PILL} group cursor-pointer outline-none tt-t1 hover:bg-[var(--tt-hover)] hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97] aria-expanded:bg-accent-soft aria-expanded:text-accent-soft-foreground`}
        >
          <Globe aria-hidden size={14} />
          {label}
          <Pencil
            aria-hidden
            size={12}
            className="opacity-50 transition-opacity group-hover:opacity-100"
          />
        </Popover.Trigger>
        <Popover.Content placement="bottom start" className="w-[min(26rem,calc(100vw-2rem))]">
          <Popover.Dialog aria-label={m.longest.change} className="tt-hue-place">
            <ChangeForm
              resource={resource}
              onDone={(didSave) => {
                setOpen(false);
                if (didSave) setSaved((count) => count + 1);
              }}
            />
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
    </span>
  );
}

function ChangeForm({
  resource,
  onDone,
}: {
  resource: Resource;
  onDone: (didSave: boolean) => void;
}) {
  const change = useChangeResource(resource.id);
  const [minutes, setMinutes] = useState(resource.longestOnlineMinutes);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (minutes === resource.longestOnlineMinutes) return onDone(false);
    change.mutate(
      { path: { id: resource.id }, body: { longestOnlineMinutes: minutes } },
      { onSuccess: () => onDone(true) },
    );
  };

  return (
    <Form className="grid gap-4" onSubmit={submit}>
      <LongestOnlineTrack
        slotMinutes={resource.slotMinutes}
        value={minutes}
        onChange={setMinutes}
      />
      <div className="flex gap-2">
        <LoadingButton type="submit" size="sm" isPending={change.isPending}>
          {m.longest.save}
        </LoadingButton>
        <Button size="sm" variant="tertiary" onPress={() => onDone(false)}>
          {m.longest.cancel}
        </Button>
      </div>
    </Form>
  );
}
