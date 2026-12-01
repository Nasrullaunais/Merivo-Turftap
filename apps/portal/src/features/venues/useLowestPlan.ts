import { useQuery } from "@tanstack/react-query";
import { MAX_PAGE_SIZE } from "@turftap/contract";
import { listMembershipPlansOptions } from "@turftap/contract/client/react-query";

/** The cheapest gym plan on sale at any venue, for "Plans from …". */
export function useLowestPlan(enabled: boolean) {
  return useQuery({
    ...listMembershipPlansOptions({ query: { active: "true", size: MAX_PAGE_SIZE } }),
    enabled,
    select: (reply) =>
      reply.data.content.toSorted((a, b) => a.price.amount - b.price.amount)[0]?.price,
  });
}
