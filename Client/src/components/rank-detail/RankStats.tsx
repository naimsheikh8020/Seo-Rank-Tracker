import {
    Calendar,
    Loader2,
    Target,
    TrendingDown,
    TrendingUp,
    Trophy,
    Minus,
} from "lucide-react";
import type { RankTracker } from "../../types/rank-tracker.types";
import {
    formatPositionChange,
    getPositionColorClass,
} from "../../utils/rank-tracker/rank-formatters";

interface RankStatsProps {
    tracking: RankTracker;
}

export default function RankStats({ tracking }: RankStatsProps) {
    const change = formatPositionChange(tracking.positionChange);
    const ChangeIcon =
        change.direction === "up"
            ? TrendingUp
            : change.direction === "down"
              ? TrendingDown
              : Minus;

    return (
        <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
            style={{ animationDelay: "100ms" }}
        >
            <div className="glass-strong rounded-2xl p-6 text-center">
                <p className="text-xs text-muted-foreground mb-2 flex items-center justify-center gap-1">
                    <Target size={14} />
                    Current Position
                </p>

                {tracking.status === "checking" ? (
                    <Loader2
                        size={32}
                        className="animate-spin mx-auto text-primary"
                    />
                ) : (
                    <p
                        className={`text-4xl font-bold ${getPositionColorClass(tracking.currentPosition)}`}
                    >
                        {tracking.currentPosition !== null
                            ? `#${tracking.currentPosition}`
                            : "Not Ranked"}
                    </p>
                )}

                {tracking.currentPage !== null && (
                    <p className="text-xs text-muted-foreground mt-1">
                        Page {tracking.currentPage}
                    </p>
                )}
            </div>

            <div className="glass rounded-2xl p-6 text-center">
                <p className="text-xs text-muted-foreground mb-2 flex items-center justify-center gap-1">
                    <TrendingUp size={14} />
                    Position Change
                </p>

                <div
                    className={`text-3xl font-bold flex items-center justify-center gap-2 ${change.className}`}
                >
                    <ChangeIcon size={16} />
                    {change.text}
                </div>

                <p className="text-xs text-muted-foreground mt-1">
                    since last check
                </p>
            </div>

            <div className="glass rounded-2xl p-6 text-center">
                <p className="text-xs text-muted-foreground mb-2 flex items-center justify-center gap-1">
                    <Trophy size={14} />
                    Best Position
                </p>

                <p
                    className={`text-3xl font-bold ${getPositionColorClass(tracking.bestPosition)}`}
                >
                    {tracking.bestPosition !== null
                        ? `#${tracking.bestPosition}`
                        : "—"}
                </p>

                <p className="text-xs text-muted-foreground mt-1">all time</p>
            </div>

            <div className="glass rounded-2xl p-6 text-center">
                <p className="text-xs text-muted-foreground mb-2 flex items-center justify-center gap-1">
                    <Calendar size={14} />
                    Data Points
                </p>

                <p className="text-3xl font-bold text-accent">
                    {tracking.rankHistory.length}
                </p>

                <p className="text-xs text-muted-foreground mt-1">
                    {tracking.lastChecked
                        ? `Last: ${new Date(tracking.lastChecked).toLocaleDateString()}`
                        : "Never checked"}
                </p>
            </div>
        </div>
    );
}
