import { Toast } from "@heroui/react";
import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";

import { EntryErrorPage, EntryNotFoundPage } from "../layout/ProblemPages";

export type RouterContext = { queryClient: QueryClient };

const toasts = <Toast.Provider placement="bottom" />;

export const Route = createRootRouteWithContext<RouterContext>()({
  component: () => (
    <>
      <Outlet />
      {toasts}
    </>
  ),
  notFoundComponent: EntryNotFoundPage,
  errorComponent: (props) => (
    <>
      <EntryErrorPage {...props} />
      {toasts}
    </>
  ),
});
