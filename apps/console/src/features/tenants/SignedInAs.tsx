import { Button } from "@heroui/react";
import { type Me, phoneShown } from "@turftap/contract";
import { LogOut, Smartphone } from "lucide-react";

import { Avatar } from "../../components/Avatar";
import shell from "../../i18n/en/shell";
import m from "../../i18n/en/tenants";
import { useSignOut } from "../../lib/auth/useSignOut";

type Props = { me: Me; signOutLabel?: string };

/** Who is signed in, so a wrong number is easy to see and leave. */
export function SignedInAs({ me, signOutLabel = shell.signOut }: Props) {
  const signOut = useSignOut();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {me.name ? (
        <Avatar name={me.name} size={36} />
      ) : (
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--tt-field)] text-muted">
          <Smartphone aria-hidden size={16} />
        </span>
      )}
      <p className="grid min-w-0 flex-1 basis-32 text-sm leading-tight">
        <span className="sr-only">{m.signedInAs} </span>
        <span className="truncate font-medium">{me.name ?? phoneShown(me.phone)}</span>
        {me.name && <span className="text-xs text-muted tabular-nums">{phoneShown(me.phone)}</span>}
      </p>
      <Button
        variant="ghost"
        size="sm"
        onPress={signOut}
        className="ms-auto shrink-0 pointer-coarse:h-11"
      >
        <LogOut aria-hidden size={16} />
        {signOutLabel}
      </Button>
    </div>
  );
}
