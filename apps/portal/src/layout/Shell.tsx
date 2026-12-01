import { Skeleton } from "@heroui/react";
import { useMatches } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";

import { CardSkeletons } from "../components/CardSkeletons";
import m from "../i18n/en/shell";
import { tenantProblemOf } from "../lib/tenant/tenantProblem";
import { useTenant } from "../lib/tenant/useTenant";
import { BottomNav } from "./BottomNav";
import { Footer } from "./Footer";
import { TenantProblemPage } from "./TenantProblemPage";
import { TopBar } from "./TopBar";

/** A cobalt band where the page's own will be, so the bar never sits on white while loading. */
function PageSkeleton() {
  return (
    <>
      <div className="tt-band h-72 pt-16" />
      <div className="tt-sheet mx-auto grid max-w-5xl gap-5 px-4 pt-8">
        <Skeleton className="h-8 w-40 rounded-md" />
        <CardSkeletons label={m.loading} />
      </div>
    </>
  );
}

/** The portal's frame. Pages open only once the tenant is known, so they never fail on their own. */
export function Shell({ children }: { children: ReactNode }) {
  const tenant = useTenant();
  const name = tenant.data?.name;
  const fullBleed = useMatches({
    select: (matches) => matches.some((one) => one.staticData.fullBleed),
  });

  useEffect(() => {
    if (name) document.title = name;
  }, [name]);

  if (tenant.isError) {
    return (
      <TenantProblemPage
        problem={tenantProblemOf(tenant.error)}
        onRetry={() => void tenant.refetch()}
        retrying={tenant.isFetching}
      />
    );
  }

  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <TopBar name={name} />
      <main className="-mt-16 flex-1 pb-16">
        {!name ? (
          <PageSkeleton />
        ) : fullBleed ? (
          children
        ) : (
          <>
            <div className="tt-band h-40 pt-16" />
            <div className="tt-sheet mx-auto max-w-5xl px-4 pt-6">{children}</div>
          </>
        )}
      </main>
      {name && <Footer name={name} />}
      {name && <BottomNav />}
    </div>
  );
}
