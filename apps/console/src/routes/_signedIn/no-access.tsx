import { createFileRoute } from "@tanstack/react-router";

import { EntryPage } from "../../components/EntryPage";
import { NoTenantAccess, NoAccessTile } from "../../features/tenants/NoTenantAccess";
import { SignedInAs } from "../../features/tenants/SignedInAs";
import { TenantPicker } from "../../features/tenants/TenantPicker";
import m from "../../i18n/en/tenants";

/** `lost` names the tenant whose Owner removed them while the console was open (SIG-04). */
type Search = { lost?: string };

export const Route = createFileRoute("/_signedIn/no-access")({
  validateSearch: (search: Record<string, unknown>): Search =>
    search.lost === undefined ? {} : { lost: String(search.lost) },
  component: NoAccessPage,
});

function NoAccessPage() {
  const { me } = Route.useRouteContext();
  const { lost } = Route.useSearch();
  if (lost === undefined) {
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
  return (
    <EntryPage
      title={m.lostAccessTitle(lost)}
      name={me.name}
      lead={<NoAccessTile />}
      footer={<SignedInAs me={me} />}
    >
      {me.tenants.length > 0 ? (
        <>
          <p className="-mt-3 text-muted text-pretty">{m.lostAccessHint}</p>
          <TenantPicker tenants={me.tenants} />
        </>
      ) : (
        <NoTenantAccess hint={m.lostAccessHint} />
      )}
    </EntryPage>
  );
}
