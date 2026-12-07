import { Users } from "lucide-react";
import type { RankTracker } from "../../types/rank-tracker.types";
import CompetitorList from "./CompetitorList";
import RankingChart from "./RankingChart";

interface RankOverviewProps {
    tracking: RankTracker;
    onViewCompetitors: () => void;
}

export default function RankOverview({
    tracking,
    onViewCompetitors,
}: RankOverviewProps) {
    return (
        <div className="space-y-6">
            <RankingChart rankHistory={tracking.rankHistory} />

            {tracking.competitors.length > 0 && (
                <div className="glass rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                            <Users size={20} className="text-accent" />
                            Top Competitors
                        </h3>

                        <button
                            onClick={onViewCompetitors}
                            className="text-sm text-primary hover:underline"
                        >
                            View All →
                        </button>
                    </div>

                    <CompetitorList
                        variant="preview"
                        competitors={tracking.competitors}
                    />
                </div>
            )}
        </div>
    );
}
