import type { RankHistory } from "../../types/rank-tracker.types";

export type RankedHistoryEntry = RankHistory & { position: number };

export function getRankedHistory(
    rankHistory: RankHistory[],
): RankedHistoryEntry[] {
    return rankHistory
        .filter(
            (entry): entry is RankedHistoryEntry =>
                entry.position !== null,
        )
        .sort(
            (a, b) =>
                new Date(a.date).getTime() - new Date(b.date).getTime(),
        );
}
