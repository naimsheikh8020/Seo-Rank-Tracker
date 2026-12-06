
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toggleRankTrackerApi } from "../../api/rank-tracker.api";
import { rankTrackerKeys } from "./rank-tracker.keys";

export const useToggleTracker = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => toggleRankTrackerApi(id),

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
