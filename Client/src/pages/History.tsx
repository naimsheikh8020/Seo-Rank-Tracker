import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import ConfirmModal from "../components/ConfirmModal";
import HistoryEmptyState from "../components/history/HistoryEmptyState";
import HistoryError from "../components/history/HistoryError";
import HistoryFilters from "../components/history/HistoryFilters";
import HistoryHeader from "../components/history/HistoryHeader";
import HistoryListItem from "../components/history/HistoryListItem";
import HistoryLoading from "../components/history/HistoryLoading";
import { useDeleteAnalysis } from "../hooks/analysis/useDeleteAnalysis";
import { useGetAnalyses } from "../hooks/analysis/useGetAnalyses";
import { useInfiniteScroll } from "../hooks/useInfiniteScroll";
import type { AnalysisItem } from "../types/analysis.types";

export default function History() {
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [sortBy, setSortBy] = useState("newest");
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

    const { data, isLoading, isError, error, fetchNextPage, hasNextPage, isFetchingNextPage } = useGetAnalyses();
    const deleteMutation = useDeleteAnalysis();
    const deleting = deleteMutation.isPending ? deleteMutation.variables : null;

    const analyses: AnalysisItem[] = useMemo(() => data?.pages.flatMap((p) => p?.analyses ?? []) ?? [], [data]);

    const processedData = useMemo(() => {
        let result = [...analyses];
        if (searchQuery) result = result.filter((a) => a.url.toLowerCase().includes(searchQuery.toLowerCase()));
        if (statusFilter !== "all") result = result.filter((a) => a.status === statusFilter);
        result.sort((a, b) => {
            if (sortBy === "newest") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            if (sortBy === "oldest") return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
            if (sortBy === "score_high") return b.overallScore - a.overallScore;
            if (sortBy === "score_low") return a.overallScore - b.overallScore;
            return 0;
        });
        return result;
    }, [analyses, searchQuery, statusFilter, sortBy]);

    const handleDeleteClick = (id: string) => setPendingDeleteId(id);
    const handleConfirmDelete = () => {
        if (!pendingDeleteId) return;
        deleteMutation.mutate(pendingDeleteId, { onSettled: () => setPendingDeleteId(null) });
    };

    const sentinelRef = useInfiniteScroll({ hasNextPage, isFetchingNextPage, fetchNextPage });

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                <HistoryHeader />
                <HistoryFilters searchQuery={searchQuery} onSearchChange={setSearchQuery} statusFilter={statusFilter} onStatusChange={setStatusFilter} sortBy={sortBy} onSortChange={setSortBy} />
                {isLoading ? (
                    <HistoryLoading />
                ) : isError ? (
                    <HistoryError message={error instanceof Error ? error.message : undefined} />
                ) : processedData.length === 0 ? (
                    <HistoryEmptyState hasSearch={Boolean(searchQuery)} />
                ) : (
                    <>
                        <div className="space-y-3" style={{ animationDelay: "200ms" }}>
                            {processedData.map((a) => <HistoryListItem key={a._id} analysis={a} deletingId={deleting} onDeleteClick={handleDeleteClick} />)}
                        </div>
                        <div ref={sentinelRef} className="h-px" />
                        {isFetchingNextPage && (
                            <div className="flex items-center justify-center py-6"><Loader2 size={20} className="text-primary animate-spin" /></div>
                        )}
                        {!hasNextPage && processedData.length > 0 && !searchQuery && statusFilter === "all" && (
                            <p className="text-center text-xs text-muted-foreground py-6">You've reached the end.</p>
                        )}
                    </>
                )}
            </div>
            <ConfirmModal open={pendingDeleteId !== null} title="Delete this analysis?" message="This will permanently remove the report. This action cannot be undone." confirmText="Delete" cancelText="Cancel" loading={deleting !== null} onConfirm={handleConfirmDelete} onCancel={() => !deleting && setPendingDeleteId(null)} />
        </div>
    );
}
