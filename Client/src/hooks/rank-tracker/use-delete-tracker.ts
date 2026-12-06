import { useMutation, useQueryClient } from "@tanstack/react-query";

import { deleteRankTrackerApi } from "../../api/rank-tracker.api";
import { rankTrackerKeys } from "./rank-tracker.keys";

export const useDeleteTracker = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteRankTrackerApi(id),

    onSuccess: (_, id) => {
      // Refresh the tracker list
      queryClient.invalidateQueries({
        queryKey: rankTrackerKeys.lists(),
      });

      // Remove deleted tracker details from cache
      queryClient.removeQueries({
        queryKey: rankTrackerKeys.detail(id),
      });
    },
  });
};