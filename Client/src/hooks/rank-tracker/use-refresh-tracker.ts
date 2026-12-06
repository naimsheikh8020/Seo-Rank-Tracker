
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { refreshRankTrackerApi } from "../../api/rank-tracker.api";
import { rankTrackerKeys } from "./rank-tracker.keys";

export const useRefreshTracker = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => refreshRankTrackerApi(id),

    onSuccess: (_, id) => {
      queryClient.invalidateQueries({
        queryKey: rankTrackerKeys.lists(),
      });

      queryClient.invalidateQueries({
        queryKey: rankTrackerKeys.detail(id),
      });
    },
  });
};
