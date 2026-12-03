import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { getMeOptions } from "@turftap/contract/client/react-query";
import { KeyRound, RotateCw } from "lucide-react";
import { useState } from "react";

import { HUE_CLASS } from "../../components/look";
import { LoadingButton } from "../../components/LoadingButton";
import m from "../../i18n/en/tenants";
import { entryTransition } from "../../lib/motion/entryTransition";
import { startPath } from "../../lib/tenant/activeTenant";

/** A locked door in the people hue: this page is about being let in as staff. */
export function NoAccessTile() {
  return (
    <span
      aria-hidden
      className={`tt-tile-solid size-16 animate-tt-pop rounded-[20px] [animation-delay:320ms] ${HUE_CLASS.people}`}
    >
      <KeyRound size={28} />
    </span>
  );
}

/** SIG-02: nobody has added this number as staff yet. Once an Owner has, one press lets them in. */
export function NoTenantAccess({ hint = m.noAccessHint }: { hint?: string }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);
  const [checkedAt, setCheckedAt] = useState<Date>();

  const checkAgain = async () => {
    setChecking(true);
    try {
      const me = (await queryClient.fetchQuery({ ...getMeOptions(), staleTime: 0 })).data;
      const to = startPath(me);
      if (to === "/no-access") setCheckedAt(new Date());
      else
        await navigate({
          to,
          viewTransition: entryTransition(to === "/" ? "tt-arrive" : "tt-step"),
        });
    } finally {
      setChecking(false);
    }
  };

  return (
    <>
      <p className="-mt-3 text-muted text-pretty">{hint}</p>
      <div className="grid gap-3">
        <LoadingButton
          size="lg"
          fullWidth
          icon={RotateCw}
          isPending={checking}
          onPress={() => void checkAgain()}
          className="h-12"
        >
          {m.checkAgain}
        </LoadingButton>
        <p aria-live="polite" className="min-h-5 text-center text-sm text-muted">
          {checkedAt && (
            <span key={checkedAt.getTime()} className="inline-block animate-tt-pop">
              {m.stillNoAccess(m.time(checkedAt))}
            </span>
          )}
        </p>
      </div>
    </>
  );
}
