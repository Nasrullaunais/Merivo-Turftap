import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { entryTransition } from "../motion/entryTransition";
import { setActiveTenantId } from "./activeTenant";

/**
 * Switches to another tenant. Cached data belongs to the old tenant, so all of it is dropped.
 * `opening` is the tenant on its way in, so its card can show it is busy.
 */
export function useOpenTenant() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [opening, setOpening] = useState<number>();
  const open = (tenantId: number) => {
    setOpening(tenantId);
    setActiveTenantId(tenantId);
    queryClient.clear();
    void navigate({ to: "/", viewTransition: entryTransition("tt-arrive") }).finally(() =>
      setOpening(undefined),
    );
  };
  return { open, opening };
}
