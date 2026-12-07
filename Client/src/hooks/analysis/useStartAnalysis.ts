import { useMutation, useQueryClient } from "@tanstack/react-query";
import { startAnalysisApi } from "../../api/analysis.api";

export const analysisKeys = {
  all: ["analysis"] as const,
  lists: () => [...analysisKeys.all, "list"] as const,
  detail: (id: string) => [...analysisKeys.all, "detail", id] as const,
};

export const useStartAnalysis = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: startAnalysisApi,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: analysisKeys.lists(),
      });
    },
  });
};