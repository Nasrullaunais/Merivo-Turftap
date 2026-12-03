import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";

import { createApp } from "../router";

/** Renders the whole console at `path`, as a user opening that address would see it. */
export function renderApp(path: string) {
  const { router, queryClient } = createApp({
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  // The same retries as in a browser, without the wait between them.
  const queries = queryClient.getDefaultOptions().queries;
  queryClient.setDefaultOptions({ queries: { ...queries, retryDelay: 0 } });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router };
}
