import { createFileRoute } from "@tanstack/react-router";

import { EntryPage } from "../../components/EntryPage";
import { NoTenantAccess, NoAccessTile } from "../../features/tenants/NoTenantAccess";
import { SignedInAs } from "../../features/tenants/SignedInAs";
import m from "../../i18n/en/tenants";

export const Route = createFileRoute("/_signedIn/no-access")({ component: NoAccessPage });

function NoAccessPage() {
  const { me } = Route.useRouteContext();
  return (
    <EntryPage
      title={m.noAccessTitle}
      name={me.name}
      lead={<NoAccessTile />}
      footer={<SignedInAs me={me} signOutLabel={m.anotherNumber} />}
    >
      <NoTenantAccess />
    </EntryPage>
  );
}
