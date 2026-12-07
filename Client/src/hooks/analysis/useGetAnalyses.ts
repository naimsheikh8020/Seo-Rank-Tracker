// import { useQuery } from "@tanstack/react-query";
// import { getAnalysesApi } from "../../api/analysis.api";
// import { analysisKeys } from "./useStartAnalysis";

// export const useGetAnalyses = () => {
//   return useQuery({
//     queryKey: analysisKeys.lists(),
//     queryFn: getAnalysesApi,
//   });
// };
import { useInfiniteQuery } from "@tanstack/react-query";
import { getAnalysesApi } from "../../api/analysis.api";
import { analysisKeys } from "./useStartAnalysis";

export const useGetAnalyses = () => {
    return useInfiniteQuery({
        queryKey: analysisKeys.lists(),
        queryFn: ({ pageParam }) => getAnalysesApi(pageParam),
        initialPageParam: 1,
        getNextPageParam: (lastPage) => {
            const pagination = lastPage?.pagination;
            if (!pagination?.hasNextPage) return undefined;
            return (pagination.page ?? 1) + 1;
        },
    });
};