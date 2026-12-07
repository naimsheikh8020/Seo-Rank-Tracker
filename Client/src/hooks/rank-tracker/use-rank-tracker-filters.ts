import { useMemo, useState } from "react";
import type { RankTracker } from "../../types/rank-tracker.types";
import {
    filterAndSortRankTrackers,
    type RankTrackerSortBy,
    type RankTrackerStatusFilter,
} from "../../utils/rank-tracker/rank-tracker-filters";

export function useRankTrackerFilters(trackers: RankTracker[]) {
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] =
        useState<RankTrackerStatusFilter>("all");
    const [sortBy, setSortBy] = useState<RankTrackerSortBy>("newest");

    const filteredTrackers = useMemo(
        () =>
            filterAndSortRankTrackers(
                trackers,
                searchQuery,
                statusFilter,
                sortBy,
            ),
        [trackers, searchQuery, statusFilter, sortBy],
    );

    return {
        searchQuery,
        setSearchQuery,
        statusFilter,
        setStatusFilter,
        sortBy,
        setSortBy,
        filteredTrackers,
    };
}
