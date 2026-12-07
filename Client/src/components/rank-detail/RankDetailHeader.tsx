import { Link } from "react-router-dom";
import { ArrowLeft, ExternalLink, Globe, RefreshCw } from "lucide-react";
import type { RankTracker } from "../../types/rank-tracker.types";

interface RankDetailHeaderProps {
    tracking: RankTracker;
    isRefreshing: boolean;
    onRefresh: () => void;
}

export default function RankDetailHeader({
    tracking,
    isRefreshing,
    onRefresh,
}: RankDetailHeaderProps) {
    return (
        <div className="mb-8">
            <Link
                to="/rank-tracker"
                className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
            >
                <ArrowLeft size={16} />
                Back to Rank Tracker
            </Link>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-medium text-foreground">
                        <span className="gradient-text">{tracking.keyword}</span>
                    </h1>

                    <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                        <Globe size={14} />
                        <span>{tracking.domain}</span>

                        <a
                            href={tracking.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline flex items-center gap-1"
                        >
                            Visit <ExternalLink size={12} />
                        </a>
                    </div>
                </div>

                <button
                    onClick={onRefresh}
                    disabled={isRefreshing || tracking.status === "checking"}
                    className="glass px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 hover:bg-muted/50 transition-all disabled:opacity-50 self-start text-foreground"
                >
                    <RefreshCw
                        size={16}
                        className={isRefreshing ? "animate-spin" : ""}
                    />
                    Refresh Now
                </button>
            </div>
        </div>
    );
}
