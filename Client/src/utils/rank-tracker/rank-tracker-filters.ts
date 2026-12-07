import type { RankTracker } from "../../types/rank-tracker.types";

export type RankTrackerStatusFilter = "all" | "active" | "paused";
export type RankTrackerSortBy =
    | "newest"
    | "rank_asc"
    | "rank_desc"
    | "change";

export function filterAndSortRankTrackers(
    trackers: RankTracker[],
    searchQuery: string,
    statusFilter: RankTrackerStatusFilter,
    sortBy: RankTrackerSortBy,
): RankTracker[] {
    const query = searchQuery.toLowerCase();
    const processedTrackers = trackers.filter((tracker) => {
        const matchesSearch =
            !query ||
            tracker.keyword.toLowerCase().includes(query) ||
            tracker.domain.toLowerCase().includes(query);
        const matchesStatus =
            statusFilter === "all" ||
            (statusFilter === "active" && tracker.active) ||
            (statusFilter === "paused" && !tracker.active);

        return matchesSearch && matchesStatus;
    });

    return processedTrackers.sort((a, b) => {
        if (sortBy === "newest") {
            return (
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            );
        }

        if (sortBy === "rank_asc") {
            return (
                (a.currentPosition ?? Infinity) -
                (b.currentPosition ?? Infinity)
            );
        }

        if (sortBy === "rank_desc") {
            return (
                (b.currentPosition ?? 0) -
                (a.currentPosition ?? 0)
            );
        }

        return (
            (b.positionChange ?? 0) -
            (a.positionChange ?? 0)
        );
    });
}
