import { AlertCircle, Clock, ExternalLink, Loader2, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import ScoreGauge from "../ScoreGauge";
import type { AnalysisItem } from "../../types/analysis.types";
import { getScoreClass } from "../../utils/score";

// Displays one analysis row in the history list.
export default function HistoryListItem({
    analysis,
    deletingId,
    onDeleteClick,
}: {
    analysis: AnalysisItem;
    deletingId: string | null;
    onDeleteClick: (id: string) => void;
}) {
    return (
        <div
            className="glass rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 hover:bg-muted/50 transition-all group"
        >
            <div className="shrink-0">
                {analysis.status === "completed" ? (
                    <ScoreGauge score={analysis.overallScore} size={52} strokeWidth={4} />
                ) : analysis.status === "processing" ? (
                    <div className="w-[52px] h-[52px] rounded-full glass flex items-center justify-center">
                        <Loader2 size={20} className="text-primary animate-spin" />
                    </div>
                ) : (
                    <div className="w-[52px] h-[52px] rounded-full glass flex items-center justify-center">
                        <AlertCircle size={20} className="text-danger" />
                    </div>
                )}
            </div>

            <div className="flex-1 min-w-0">
                <Link
                    to={`/report/${analysis._id}`}
                    className="text-sm font-medium text-foreground hover:text-primary transition-colors truncate block"
                >
                    {(() => {
                        try {
                            return new URL(analysis.url).hostname;
                        } catch {
                            return analysis.url;
                        }
                    })()}
                </Link>
                <p className="text-xs text-muted-foreground truncate mt-0.5">{analysis.url}</p>
                <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock size={12} />
                        {new Date(analysis.createdAt).toLocaleDateString()}
                    </span>
                    <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                            analysis.status === "completed"
                                ? "bg-success/10 text-success"
                                : analysis.status === "processing"
                                ? "bg-primary/10 text-primary"
                                : "bg-danger/10 text-danger"
                        }`}
                    >
                        {analysis.status}
                    </span>
                </div>
            </div>

            {analysis.status === "completed" && (
                <div className="hidden lg:grid grid-cols-4 gap-4">
                    {[
                        { label: "SEO", value: analysis.categories.seo },
                        { label: "Perf", value: analysis.categories.performance },
                        { label: "A11y", value: analysis.categories.accessibility },
                        { label: "BP", value: analysis.categories.bestPractices },
                    ].map((category) => (
                        <div key={category.label} className="text-center w-12">
                            <p className={`text-sm font-bold ${getScoreClass(category.value)}`}>{category.value}</p>
                            <p className="text-[10px] text-muted-foreground">{category.label}</p>
                        </div>
                    ))}
                </div>
            )}

            <div className="flex items-center gap-2 shrink-0">
                <Link
                    to={`/report/${analysis._id}`}
                    className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-all"
                    title="View Report"
                >
                    <ExternalLink size={16} />
                </Link>
                <button
                    onClick={() => onDeleteClick(analysis._id)}
                    disabled={deletingId === analysis._id}
                    className="p-2 rounded-lg hover:bg-danger/10 text-muted-foreground hover:text-danger transition-all disabled:opacity-50"
                    title="Delete"
                >
                    {deletingId === analysis._id ? (
                        <Loader2 size={16} className="animate-spin" />
                    ) : (
                        <Trash2 size={16} />
                    )}
                </button>
            </div>
        </div>
    );
}
