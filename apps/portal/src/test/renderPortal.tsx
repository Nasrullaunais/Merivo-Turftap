import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";

import { createApp } from "../router";

/** The whole portal, opened at `path`, as a customer's browser would. */
export function renderPortal(path = "/") {
  window.history.replaceState(null, "", path);
  const { router, queryClient } = createApp();
  // The same retries as in a browser, without the wait between them.
  const queries = queryClient.getDefaultOptions().queries;
  queryClient.setDefaultOptions({ queries: { ...queries, retryDelay: 0 } });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

/** One page of a list reply. */
export const page = <T,>(content: T[]) => ({
  content,
  page: 0,
  size: 20,
  totalElements: content.length,
  totalPages: 1,
});
