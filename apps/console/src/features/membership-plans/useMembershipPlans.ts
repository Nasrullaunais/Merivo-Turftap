import { useQuery } from "@tanstack/react-query";
import { listMembershipPlansOptions } from "@turftap/contract/client/react-query";

const LIST_SIZE = 100;

/** Every plan the caller may see, on sale or turned off. The API leaves out venues they don't work at. */
export function useMembershipPlans() {
  return useQuery({
    ...listMembershipPlansOptions({ query: { size: LIST_SIZE } }),
    select: (reply) => reply.data.content,
  });
}
