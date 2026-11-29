import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listCustomersOptions } from "@turftap/contract/client/react-query";
import { useEffect, useState } from "react";

// Fewer letters than this match too many customers to be worth listing.
const MIN_SEARCH_LENGTH = 3;
const MAX_MATCHES = 6;
const TYPING_PAUSE_MS = 180;

/** The value once typing has paused, so each key press doesn't ask the API. */
function useSettled(value: string) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [value]);
  return settled;
}

/** D-23: customers whose phone or name holds what was typed ("077 123" finds +94771234567). */
export function useCustomerSearch(typed: string) {
  const search = useSettled(typed.trim());
  const isLongEnough = search.length >= MIN_SEARCH_LENGTH;
  const query = useQuery({
    ...listCustomersOptions({ query: { search, size: MAX_MATCHES } }),
    enabled: isLongEnough,
    placeholderData: keepPreviousData,
    select: (reply) => reply.data.content,
  });
  return {
    customers: isLongEnough && typed.trim().length >= MIN_SEARCH_LENGTH ? query.data : undefined,
    isSearching: typed.trim() !== search || query.isFetching,
  };
}
