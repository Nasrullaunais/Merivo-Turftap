import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createPriceRuleMutation,
  deletePriceRuleMutation,
  getResourceQueryKey,
  listPriceRulesQueryKey,
  listResourcesQueryKey,
  updateResourceMutation,
} from "@turftap/contract/client/react-query";

function useReloadList() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: listPriceRulesQueryKey() });
}

export function useAddPriceRule() {
  return useMutation({ ...createPriceRuleMutation(), onSuccess: useReloadList() });
}

export function useDeletePriceRule() {
  return useMutation({ ...deletePriceRuleMutation(), onSuccess: useReloadList() });
}

/** The default price is the resource's own; its page and its venue's cards both show it. */
export function useChangeDefaultPrice(resourceId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    ...updateResourceMutation(),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: getResourceQueryKey({ path: { id: resourceId } }),
        }),
        queryClient.invalidateQueries({ queryKey: listResourcesQueryKey() }),
      ]),
  });
}
