import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteAnalysisApi } from "../../api/analysis.api";
import { analysisKeys } from "./useStartAnalysis";

export const useDeleteAnalysis = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteAnalysisApi,

    onSuccess: (_, id) => {
      queryClient.invalidateQueries({
        queryKey: analysisKeys.lists(),
      });

      queryClient.removeQueries({
        queryKey: analysisKeys.detail(id),
      });
    },
  });
};