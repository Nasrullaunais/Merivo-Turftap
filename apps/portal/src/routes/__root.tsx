import { Toast } from "@heroui/react";
import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet, retainSearchParams } from "@tanstack/react-router";

import { ErrorPage } from "../components/ErrorPage";
import { NotFoundPage } from "../components/NotFoundPanel";
import m from "../i18n/en/shell";
import { Shell } from "../layout/Shell";

export type RouterContext = { queryClient: QueryClient };

type RootSearch = { tenant?: string };

export const Route = createRootRouteWithContext<RouterContext>()({
  // Locally the tenant comes from `?tenant=`, so every link keeps it.
  validateSearch: (search): RootSearch =>
    typeof search.tenant === "string" ? { tenant: search.tenant } : {},
  search: { middlewares: [retainSearchParams(["tenant"])] },
  component: () => (
    <>
      <Shell>
        <Outlet />
      </Shell>
      <Toast.Provider placement="bottom" />
    </>
  ),
  notFoundComponent: () => <NotFoundPage {...m.pageNotFound} />,
  errorComponent: (props) => (
    <>
      <Shell>
        <ErrorPage {...props} />
      </Shell>
      <Toast.Provider placement="bottom" />
    </>
  ),
});
