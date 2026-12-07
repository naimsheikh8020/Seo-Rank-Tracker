import type { RankTracker } from "../../types/rank-tracker.types";
import RankTrackerCard from "./RankTrackerCard";

interface RankTrackerListProps {
    trackers: RankTracker[];
    refreshingId: string | null;
    deletingId: string | null;
    togglePending: boolean;
    onRefresh: (id: string) => void;
    onToggle: (id: string) => void;
    onDelete: (id: string) => void;
}

export default function RankTrackerList({
    trackers,
    refreshingId,
    deletingId,
    togglePending,
    onRefresh,
    onToggle,
    onDelete,
}: RankTrackerListProps) {
    return (
        <div className="space-y-3" style={{ animationDelay: "200ms" }}>
            {trackers.map((tracker) => (
                <RankTrackerCard
                    key={tracker._id}
                    tracker={tracker}
                    isRefreshing={refreshingId === tracker._id}
                    isDeleting={deletingId === tracker._id}
                    togglePending={togglePending}
                    onRefresh={onRefresh}
                    onToggle={onToggle}
                    onDelete={onDelete}
                />
            ))}
        </div>
    );
}
