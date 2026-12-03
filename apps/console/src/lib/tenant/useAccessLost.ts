import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { MyTenant } from "@turftap/contract";
import { getMeOptions } from "@turftap/contract/client/react-query";

import { isSignedIn } from "../auth/session";
import { entryTransition } from "../motion/entryTransition";
import { clearActiveTenantId } from "./activeTenant";

/**
 * SIG-04: the API refused this tenant, so the console leaves it for the no-access page, which
 * names it and offers the tenants the person still has.
 */
export function useAccessLost() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async (tenant: MyTenant) => {
    // A 401 here has already sent them to sign in, through the query client.
    await queryClient.fetchQuery({ ...getMeOptions(), staleTime: 0 }).catch(() => undefined);
    if (!isSignedIn()) return;
    clearActiveTenantId();
    await navigate({
      to: "/no-access",
      search: { lost: tenant.name },
      viewTransition: entryTransition("tt-leave"),
    });
  };
}
