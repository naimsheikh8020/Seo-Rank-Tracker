import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { getAnalysisApi } from "../../api/analysis.api";
import { analysisKeys } from "./useStartAnalysis";

export const useGetAnalysis = (id: string) => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: analysisKeys.detail(id),
    queryFn: () => getAnalysisApi(id),
    enabled: Boolean(id),

    refetchInterval: (query) => {
      const status = query.state.data?.analysis?.status;
      if (status === "completed" || status === "failed") return false;
      return 3000;
    },
    refetchIntervalInBackground: false,
  });

  const status = query.data?.analysis?.status;

  // ✅ Safely invalidate ONCE when completed
  useEffect(() => {
    if (status === "completed" || status === "failed") {
      queryClient.invalidateQueries({ queryKey: ["auth"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    }
  }, [status, queryClient]);

  return query;
};