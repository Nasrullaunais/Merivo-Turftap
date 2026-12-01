import { createFileRoute } from "@tanstack/react-router";

import { EntryPage } from "../../components/EntryPage";
import { SignedInAs } from "../../features/tenants/SignedInAs";
import { TenantPicker } from "../../features/tenants/TenantPicker";
import m from "../../i18n/en/tenants";
import { getActiveTenantId } from "../../lib/tenant/activeTenant";

export const Route = createFileRoute("/_signedIn/choose-tenant")({ component: ChooseTenantPage });

function ChooseTenantPage() {
  const { me } = Route.useRouteContext();
  return (
    <EntryPage title={m.pickTitle} name={me.name} footer={<SignedInAs me={me} />}>
      <TenantPicker tenants={me.tenants} openNowId={getActiveTenantId()} />
    </EntryPage>
  );
}
