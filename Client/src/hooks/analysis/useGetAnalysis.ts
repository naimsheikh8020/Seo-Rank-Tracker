import { useQuery } from "@tanstack/react-query";
import { getAnalysisApi } from "../../api/analysis.api";
import { analysisKeys } from "./useStartAnalysis";

export const useGetAnalysis = (id: string) => {
  return useQuery({
    queryKey: analysisKeys.detail(id),
    queryFn: () => getAnalysisApi(id),

    enabled: Boolean(id),

    refetchInterval: (query) => {
      const status = query.state.data?.analysis?.status;

      if (status === "completed" || status === "failed") {
        return false;
      }

      return 3000;
    },

    refetchIntervalInBackground: false,
  });
};