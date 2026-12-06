
// import { useQuery } from "@tanstack/react-query";

// import { getRankTrackersApi } from "../../api/rank-tracker.api";
// import { rankTrackerKeys } from "./rank-tracker.keys";

// export const useRankTrackers = () => {
//   return useQuery({
//     queryKey: rankTrackerKeys.lists(),
//     queryFn: getRankTrackersApi,
//     select: (response) => response.keywords,
//   });
// };
import { useQuery } from "@tanstack/react-query";

import { getRankTrackersApi } from "../../api/rank-tracker.api";
import { rankTrackerKeys } from "./rank-tracker.keys";

export function useRankTrackers() {
    return useQuery({
        queryKey: rankTrackerKeys.lists(),
        queryFn: getRankTrackersApi,
        select: (response) => response.keywords,
        refetchInterval: (query) =>
            query.state.data?.keywords.some(
                (keyword) => keyword.status === "checking",
            )
                ? 5_000
                : false,
    });
}