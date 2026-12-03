import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createResourceMutation,
  deleteResourceMutation,
  getResourceQueryKey,
  listResourcesQueryKey,
  updateResourceMutation,
} from "@turftap/contract/client/react-query";

function useReloadList() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: listResourcesQueryKey() });
}

export function useAddResource() {
  return useMutation({ ...createResourceMutation(), onSuccess: useReloadList() });
}

export function useChangeResource(resourceId: number) {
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

export function useTurnOffResource() {
  return useMutation({ ...deleteResourceMutation(), onSuccess: useReloadList() });
}
