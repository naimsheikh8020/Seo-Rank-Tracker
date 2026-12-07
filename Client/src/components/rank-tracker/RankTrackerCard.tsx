import { Link } from "react-router-dom";
import {
    Clock,
    ExternalLink,
    Eye,
    EyeOff,
    Globe,
    Loader2,
    RefreshCw,
    Trash2,
} from "lucide-react";
import type { RankTracker } from "../../types/rank-tracker.types";
import {
    getChangeIndicator,
    getPositionBadge,
} from "../../utils/rank-tracker/rank-formatters";

interface RankTrackerCardProps {
    tracker: RankTracker;
    isRefreshing: boolean;
    isDeleting: boolean;
    togglePending: boolean;
    onRefresh: (id: string) => void;
    onToggle: (id: string) => void;
    onDelete: (id: string) => void;
}

export default function RankTrackerCard({
    tracker,
    isRefreshing,
    isDeleting,
    togglePending,
    onRefresh,
    onToggle,
    onDelete,
}: RankTrackerCardProps) {
    const positionBadge = getPositionBadge(tracker.currentPosition);
    const change = getChangeIndicator(tracker.positionChange);

    return (
        <div
            className={`glass rounded-xl p-5 hover:bg-muted/50 transition-all ${!tracker.active ? "opacity-50" : ""}`}
        >
            <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                <div className="flex items-center gap-4 lg:w-32 shrink-0">
                    {tracker.status === "checking" ? (
                        <div className="w-16 h-16 rounded-xl glass flex items-center justify-center">
                            <Loader2
                                size={24}
                                className="text-primary animate-spin"
                            />
                        </div>
                    ) : (
                        <div
                            className={`w-16 h-16 rounded-xl flex items-center justify-center text-lg font-bold ${positionBadge.className}`}
                        >
                            {tracker.currentPosition
                                ? `#${tracker.currentPosition}`
                                : "—"}
                        </div>
                    )}

                    {tracker.status === "completed" &&
                        tracker.currentPosition !== null && (
                            <div className="text-center mt-1">
                                <div
                                    className={`flex items-center justify-center gap-1 text-sm font-medium ${change.className}`}
                                >
                                    {change.icon}
                                    {change.text}
                                </div>
                                <p className="text-[10px] text-muted-foreground mt-0.5">
                                    change
                                </p>
                            </div>
                        )}
                </div>

                <div className="flex-1 min-w-0">
                    <Link
                        to={`/rank/${tracker._id}`}
                        className="text-base font-semibold text-foreground hover:text-primary transition-colors block truncate"
                    >
                        {tracker.keyword}
                    </Link>

                    <div className="flex items-center gap-2 mt-1">
                        <Globe
                            size={12}
                            className="text-muted-foreground"
                        />
                        <span className="text-sm text-muted-foreground truncate">
                            {tracker.domain}
                        </span>

                        {tracker.currentPage && (
                            <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                                Page {tracker.currentPage}
                            </span>
                        )}
                    </div>

                    {tracker.lastChecked && (
                        <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                            <Clock size={10} />
                            Last checked:{" "}
                            {new Date(tracker.lastChecked).toLocaleString()}
                        </div>
                    )}
                </div>

                {tracker.status === "completed" && (
                    <div className="hidden md:flex items-center gap-5">
                        <div className="text-center">
                            <p className="text-sm font-bold text-primary">
                                {tracker.bestPosition ?? "—"}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                                Best
                            </p>
                        </div>

                        <div className="text-center">
                            <p className="text-sm font-bold text-accent">
                                {tracker.competitors?.length || 0}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                                Competitors
                            </p>
                        </div>
                    </div>
                )}

                <div className="flex items-center gap-1.5 shrink-0">
                    <Link
                        to={`/rank/${tracker._id}`}
                        className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-all"
                        title="View Details"
                    >
                        <ExternalLink size={16} />
                    </Link>

                    <button
                        onClick={() => onRefresh(tracker._id)}
                        disabled={
                            isRefreshing || tracker.status === "checking"
                        }
                        className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-all disabled:opacity-30"
                        title="Refresh Ranking"
                    >
                        <RefreshCw
                            size={16}
                            className={isRefreshing ? "animate-spin" : ""}
                        />
                    </button>

                    <button
                        onClick={() => onToggle(tracker._id)}
                        disabled={togglePending}
                        className={`p-2 rounded-lg hover:bg-muted transition-all disabled:opacity-50 ${tracker.active ? "text-success hover:text-success" : "text-muted-foreground hover:text-foreground"}`}
                        title={
                            tracker.active
                                ? "Pause Tracking"
                                : "Resume Tracking"
                        }
                    >
                        {tracker.active ? (
                            <Eye size={16} />
                        ) : (
                            <EyeOff size={16} />
                        )}
                    </button>

                    <button
                        onClick={() => onDelete(tracker._id)}
                        disabled={isDeleting}
                        className="p-2 rounded-lg hover:bg-danger/10 text-muted-foreground hover:text-danger transition-all disabled:opacity-50"
                        title="Delete"
                    >
                        {isDeleting ? (
                            <Loader2 size={16} className="animate-spin" />
                        ) : (
                            <Trash2 size={16} />
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
