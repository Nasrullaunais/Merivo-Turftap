import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { AppShell } from "../../layout/AppShell";
import { ErrorPage, NotFoundPage } from "../../layout/ProblemPages";
import { useLiveUpdates } from "../../lib/live-updates/useLiveUpdates";
import { chooseTenant, setActiveTenantId } from "../../lib/tenant/activeTenant";
import { useAccessLost } from "../../lib/tenant/useAccessLost";

export const Route = createFileRoute("/_signedIn/_tenant")({
  beforeLoad: ({ context }) => {
    const choice = chooseTenant(context.me);
    if (choice.kind === "pick") throw redirect({ to: "/choose-tenant" });
    if (choice.kind === "noAccess") throw redirect({ to: "/no-access" });
    if (choice.kind === "noTenant") return { tenant: undefined };
    setActiveTenantId(choice.tenant.id);
    return { tenant: choice.tenant };
  },
  component: () => (
    <TenantLayout>
      <Outlet />
    </TenantLayout>
  ),
  notFoundComponent: () => (
    <TenantLayout>
      <NotFoundPage />
    </TenantLayout>
  ),
  errorComponent: (props) => (
    <TenantLayout>
      <ErrorPage {...props} />
    </TenantLayout>
  ),
});

function TenantLayout({ children }: { children: ReactNode }) {
  const { me, tenant } = Route.useRouteContext();
  const leave = useAccessLost();
  useLiveUpdates(tenant?.id, () => void (tenant && leave(tenant)));
  return (
    <AppShell tenant={tenant} canSwitchTenant={me.tenants.length > 1}>
      {children}
    </AppShell>
  );
}
