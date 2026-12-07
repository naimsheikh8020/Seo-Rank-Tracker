import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import {
    Clock, Trash2, ExternalLink, Search, AlertCircle, Loader2, Filter, ArrowUpDown,
} from "lucide-react";
import ScoreGauge from "../components/ScoreGauge";
import ConfirmModal from "../components/ConfirmModal";
import { useGetAnalyses } from "../hooks/analysis/useGetAnalyses";
import { useDeleteAnalysis } from "../hooks/analysis/useDeleteAnalysis";

interface AnalysisItem {
    _id: string;
    url: string;
    overallScore: number;
    status: string;
    createdAt: string;
    categories: {
        seo: number;
        performance: number;
        accessibility: number;
        bestPractices: number;
    };
}

export default function History() {
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [sortBy, setSortBy] = useState("newest");

    // Modal state
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

    const {
        data,
        isLoading,
        isError,
        error,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useGetAnalyses();

    const deleteMutation = useDeleteAnalysis();
    const deleting = deleteMutation.isPending ? deleteMutation.variables : null;

    const analyses: AnalysisItem[] = useMemo(
        () => data?.pages.flatMap((p) => p?.analyses ?? []) ?? [],
        [data]
    );

    const getScoreClass = (s: number) => {
        if (s >= 80) return "score-good";
        if (s >= 50) return "score-medium";
        return "score-poor";
    };

    const processedData = useMemo(() => {
        let result = [...analyses];

        if (searchQuery) {
            result = result.filter((a) =>
                a.url.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        if (statusFilter !== "all") {
            result = result.filter((a) => a.status === statusFilter);
        }

        result.sort((a, b) => {
            if (sortBy === "newest") {
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            } else if (sortBy === "oldest") {
                return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
            } else if (sortBy === "score_high") {
                return b.overallScore - a.overallScore;
            } else if (sortBy === "score_low") {
                return a.overallScore - b.overallScore;
            }
            return 0;
        });

        return result;
    }, [analyses, searchQuery, statusFilter, sortBy]);

    // Open modal instead of window.confirm
    const handleDeleteClick = (id: string) => {
        setPendingDeleteId(id);
    };

    // Called from the modal's confirm button
    const handleConfirmDelete = () => {
        if (!pendingDeleteId) return;
        deleteMutation.mutate(pendingDeleteId, {
            onSettled: () => setPendingDeleteId(null),
        });
    };

    // Infinite scroll sentinel
    const sentinelRef = useRef<HTMLDivElement | null>(null);

    const handleObserver = useCallback(
        (entries: IntersectionObserverEntry[]) => {
            const target = entries[0];
            if (target.isIntersecting && hasNextPage && !isFetchingNextPage) {
                fetchNextPage();
            }
        },
        [hasNextPage, isFetchingNextPage, fetchNextPage]
    );

    useEffect(() => {
        const node = sentinelRef.current;
        if (!node) return;

        const observer = new IntersectionObserver(handleObserver, {
            rootMargin: "200px",
        });
        observer.observe(node);

        return () => observer.disconnect();
    }, [handleObserver]);

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-medium text-foreground">
                            Analysis <span className="gradient-text">History</span>
                        </h1>
                        <p className="text-muted-foreground text-sm mt-1">
                            View and manage all your past SEO analyses.
                        </p>
                    </div>
                    <Link
                        to="/analyze"
                        className="bg-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity self-start"
                        style={{ color: "var(--background)" }}
                    >
                        New Analysis
                    </Link>
                </div>

                {/* Filters Row */}
                <div className="mb-6 flex flex-col md:flex-row gap-3" style={{ animationDelay: "100ms" }}>
                    <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2 flex-1">
                        <Search size={18} className="text-muted-foreground" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by URL..."
                            className="bg-transparent text-sm text-foreground placeholder-muted-foreground outline-none flex-1"
                            id="history-search-input"
                        />
                    </div>

                    <div className="flex gap-3">
                        <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2">
                            <Filter size={16} className="text-muted-foreground" />
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="bg-transparent text-sm text-foreground outline-none appearance-none pr-4 cursor-pointer"
                            >
                                <option value="all" className="bg-background">All Status</option>
                                <option value="completed" className="bg-background">Completed</option>
                                <option value="processing" className="bg-background">Processing</option>
                                <option value="failed" className="bg-background">Failed</option>
                            </select>
                        </div>
                        <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2">
                            <ArrowUpDown size={16} className="text-muted-foreground" />
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="bg-transparent text-sm text-foreground outline-none appearance-none pr-4 cursor-pointer"
                            >
                                <option value="newest" className="bg-background">Newest First</option>
                                <option value="oldest" className="bg-background">Oldest First</option>
                                <option value="score_high" className="bg-background">Highest Score</option>
                                <option value="score_low" className="bg-background">Lowest Score</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* List */}
                {isLoading ? (
                    <div className="flex items-center justify-center py-30">
                        <div className="size-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : isError ? (
                    <div className="glass rounded-2xl p-12 text-center">
                        <AlertCircle size={48} className="mx-auto text-danger mb-4" />
                        <h3 className="text-lg font-semibold text-foreground mb-2">Couldn't load history</h3>
                        <p className="text-sm text-muted-foreground">
                            {(error as Error)?.message || "Please try again."}
                        </p>
                    </div>
                ) : processedData.length === 0 ? (
                    <div className="glass rounded-2xl p-12 text-center">
                        <Search size={48} className="mx-auto text-muted-foreground mb-4 opacity-50" />
                        <h3 className="text-lg font-semibold text-foreground mb-2">
                            {searchQuery ? "No matching analyses" : "No analyses yet"}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                            {searchQuery ? "Try a different search term." : "Run your first SEO analysis to see it here."}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="space-y-3" style={{ animationDelay: "200ms" }}>
                            {processedData.map((a) => (
                                <div
                                    key={a._id}
                                    className="glass rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 hover:bg-muted/50 transition-all group"
                                >
                                    <div className="shrink-0">
                                        {a.status === "completed" ? (
                                            <ScoreGauge score={a.overallScore} size={52} strokeWidth={4} />
                                        ) : a.status === "processing" ? (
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
                                            to={`/report/${a._id}`}
                                            className="text-sm font-medium text-foreground hover:text-primary transition-colors truncate block"
                                        >
                                            {(() => {
                                                try {
                                                    return new URL(a.url).hostname;
                                                } catch {
                                                    return a.url;
                                                }
                                            })()}
                                        </Link>
                                        <p className="text-xs text-muted-foreground truncate mt-0.5">{a.url}</p>
                                        <div className="flex items-center gap-3 mt-1.5">
                                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                                                <Clock size={12} />
                                                {new Date(a.createdAt).toLocaleDateString()}
                                            </span>
                                            <span
                                                className={`text-xs px-2 py-0.5 rounded-full ${
                                                    a.status === "completed"
                                                        ? "bg-success/10 text-success"
                                                        : a.status === "processing"
                                                        ? "bg-primary/10 text-primary"
                                                        : "bg-danger/10 text-danger"
                                                }`}
                                            >
                                                {a.status}
                                            </span>
                                        </div>
                                    </div>

                                    {a.status === "completed" && (
                                        <div className="hidden lg:grid grid-cols-4 gap-4">
                                            {[
                                                { label: "SEO", value: a.categories.seo },
                                                { label: "Perf", value: a.categories.performance },
                                                { label: "A11y", value: a.categories.accessibility },
                                                { label: "BP", value: a.categories.bestPractices },
                                            ].map((c) => (
                                                <div key={c.label} className="text-center w-12">
                                                    <p className={`text-sm font-bold ${getScoreClass(c.value)}`}>{c.value}</p>
                                                    <p className="text-[10px] text-muted-foreground">{c.label}</p>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <div className="flex items-center gap-2 shrink-0">
                                        <Link
                                            to={`/report/${a._id}`}
                                            className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-all"
                                            title="View Report"
                                        >
                                            <ExternalLink size={16} />
                                        </Link>
                                        <button
                                            onClick={() => handleDeleteClick(a._id)}
                                            disabled={deleting === a._id}
                                            className="p-2 rounded-lg hover:bg-danger/10 text-muted-foreground hover:text-danger transition-all disabled:opacity-50"
                                            title="Delete"
                                        >
                                            {deleting === a._id ? (
                                                <Loader2 size={16} className="animate-spin" />
                                            ) : (
                                                <Trash2 size={16} />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div ref={sentinelRef} className="h-px" />

                        {isFetchingNextPage && (
                            <div className="flex items-center justify-center py-6">
                                <Loader2 size={20} className="text-primary animate-spin" />
                            </div>
                        )}

                        {!hasNextPage && processedData.length > 0 && !searchQuery && statusFilter === "all" && (
                            <p className="text-center text-xs text-muted-foreground py-6">
                                You've reached the end.
                            </p>
                        )}
                    </>
                )}
            </div>

            {/* Delete confirmation modal */}
            <ConfirmModal
                open={pendingDeleteId !== null}
                title="Delete this analysis?"
                message="This will permanently remove the report. This action cannot be undone."
                confirmText="Delete"
                cancelText="Cancel"
                loading={deleting !== null}
                onConfirm={handleConfirmDelete}
                onCancel={() => !deleting && setPendingDeleteId(null)}
            />
        </div>
    );
}