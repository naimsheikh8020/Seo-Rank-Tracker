import { useQuery } from "@tanstack/react-query";
import { getAnalysesApi } from "../../api/analysis.api";
import { analysisKeys } from "./useStartAnalysis";

export const useGetAnalyses = () => {
  return useQuery({
    queryKey: analysisKeys.lists(),
    queryFn: getAnalysesApi,
  });
};