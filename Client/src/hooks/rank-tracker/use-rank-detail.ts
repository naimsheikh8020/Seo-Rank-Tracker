
import { useQuery } from "@tanstack/react-query";

import { getRankTrackerByIdApi } from "../../api/rank-tracker.api";
import { rankTrackerKeys } from "./rank-tracker.keys";

export const useRankDetail = (id: string) => {
  return useQuery({
    queryKey: rankTrackerKeys.detail(id),
    queryFn: () => getRankTrackerByIdApi(id),
    enabled: Boolean(id),
    select: (response) => response.tracking,
  });
};
