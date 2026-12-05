import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Money } from "@turftap/contract/client";
import {
  createPaymentMutation,
  listMembershipsQueryKey,
} from "@turftap/contract/client/react-query";

/** PAY-08: cash for a membership's Balance. A refusal shows where it was taken. */
export function useTakeCash(membershipId: number, onDone: () => void) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    ...createPaymentMutation(),
    meta: { silent: true },
    onSuccess: onDone,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: listMembershipsQueryKey() });
      void queryClient.invalidateQueries({ queryKey: [{ _id: "getMembership" }] });
      void queryClient.invalidateQueries({ queryKey: [{ _id: "listHistory" }] });
    },
  });
  return {
    ...mutation,
    take: (amount: Money) =>
      mutation.mutateAsync({ body: { kind: "CASH", membershipId, amount, note: null } }),
  };
}
