import { Calendar, Clock } from "lucide-react";
import type { RankHistory as RankHistoryEntry } from "../../types/rank-tracker.types";
import { getPositionColorClass } from "../../utils/rank-tracker/rank-formatters";

interface RankingHistoryProps {
    rankHistory: RankHistoryEntry[];
}

export default function RankingHistory({
    rankHistory,
}: RankingHistoryProps) {
    return (
        <div className="glass rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Clock size={20} className="text-accent" />
                Ranking History
            </h3>

            {rankHistory.length > 0 ? (
                <div className="space-y-2">
                    {[...rankHistory]
                        .sort(
                            (a, b) =>
                                new Date(b.date).getTime() -
                                new Date(a.date).getTime(),
                        )
                        .map((entry, index) => (
                            <div
                                key={index}
                                className="glass rounded-xl p-4 flex items-center gap-4 hover:bg-muted/50 transition-all"
                            >
                                <div
                                    className={`w-12 h-12 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${
                                        entry.position === null
                                            ? "bg-muted text-muted-foreground border border-border"
                                            : entry.position <= 3
                                              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                              : entry.position <= 10
                                                ? "bg-primary/15 text-primary border border-primary/30"
                                                : entry.position <= 20
                                                  ? "bg-accent/15 text-accent border border-accent/30"
                                                  : "bg-danger/15 text-danger border border-danger/30"
                                    }`}
                                >
                                    {entry.position !== null
                                        ? `#${entry.position}`
                                        : "—"}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-foreground">
                                        {new Date(entry.date).toLocaleDateString(
                                            "en-US",
                                            {
                                                weekday: "short",
                                                year: "numeric",
                                                month: "short",
                                                day: "numeric",
                                            },
                                        )}
                                    </p>

                                    <div className="flex items-center gap-3 mt-0.5">
                                        {entry.page !== null && (
                                            <span className="text-xs text-muted-foreground">
                                                Page {entry.page}
                                            </span>
                                        )}

                                        {entry.title && (
                                            <span className="text-xs text-muted-foreground truncate">
                                                {entry.title}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="text-right shrink-0">
                                    <p
                                        className={`text-lg font-bold ${getPositionColorClass(entry.position)}`}
                                    >
                                        {entry.position ?? "N/R"}
                                    </p>
                                </div>
                            </div>
                        ))}
                </div>
            ) : (
                <div className="text-center py-12 text-muted-foreground">
                    <Calendar size={32} className="mx-auto mb-2 opacity-50" />
                    <p className="text-sm">
                        No history data yet. Data will appear after the first
                        rank check.
                    </p>
                </div>
            )}
        </div>
    );
}
