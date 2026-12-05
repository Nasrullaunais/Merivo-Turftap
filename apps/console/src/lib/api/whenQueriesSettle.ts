import type { QueryClient } from "@tanstack/react-query";

/** How long nothing may be fetching before the page counts as loaded; a page can start a second
 * query as soon as its first one lands. */
const QUIET_MS = 150;
/** A slow or failing request stops holding the page back after this long. */
export const SETTLE_LIMIT_MS = 3000;

/** Resolves once no query has been fetching for a moment, or after SETTLE_LIMIT_MS at most. */
export function whenQueriesSettle(queryClient: QueryClient): Promise<void> {
  return new Promise((resolve) => {
    let quiet: ReturnType<typeof setTimeout> | undefined;
    const done = () => {
      stopWatching();
      clearTimeout(quiet);
      clearTimeout(limit);
      resolve();
    };
    const check = () => {
      clearTimeout(quiet);
      if (queryClient.isFetching() === 0) quiet = setTimeout(done, QUIET_MS);
    };
    const stopWatching = queryClient.getQueryCache().subscribe(check);
    const limit = setTimeout(done, SETTLE_LIMIT_MS);
    check();
  });
}
