import { useState } from "react";
import type { FormEvent } from "react";
import { AlertCircle } from "lucide-react";

import AddKeywordModal from "../components/rank-tracker/AddKeywordModal";
import DeleteKeywordModal from "../components/rank-tracker/DeleteKeywordModal";
import RankTrackerEmpty from "../components/rank-tracker/RankTrackerEmpty";
import RankTrackerFilters from "../components/rank-tracker/RankTrackerFilters";
import RankTrackerHeader from "../components/rank-tracker/RankTrackerHeader";
import RankTrackerList from "../components/rank-tracker/RankTrackerList";
import { useCreateTracker } from "../hooks/rank-tracker/use-create-tracker";
import { useDeleteTracker } from "../hooks/rank-tracker/use-delete-tracker";
import { useRankTrackerFilters } from "../hooks/rank-tracker/use-rank-tracker-filters";
import { useRankTrackers } from "../hooks/rank-tracker/use-rank-trackers";
import { useRefreshTracker } from "../hooks/rank-tracker/use-refresh-tracker";
import { useToggleTracker } from "../hooks/rank-tracker/use-toggle-tracker";

function getErrorMessage(error: unknown): string {
    if (typeof error === "object" && error !== null && "response" in error) {
        const response = error.response;
        if (
            typeof response === "object" &&
            response !== null &&
            "data" in response
        ) {
            const data = response.data;
            if (
                typeof data === "object" &&
                data !== null &&
                "message" in data &&
                typeof data.message === "string"
            ) {
                return data.message;
            }
        }
    }

    return error instanceof Error
        ? error.message
        : "Something went wrong. Please try again.";
}

export default function RankTracker() {
    const [showAddModal, setShowAddModal] = useState(false);
    const [newKeyword, setNewKeyword] = useState("");
    const [newUrl, setNewUrl] = useState("");
    const [addError, setAddError] = useState("");
    const [refreshing, setRefreshing] = useState<string | null>(null);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

    const {
        data: keywords = [],
        isLoading: loading,
        isError,
        error,
    } = useRankTrackers();
    const createMutation = useCreateTracker();
    const deleteMutation = useDeleteTracker();
    const refreshMutation = useRefreshTracker();
    const toggleMutation = useToggleTracker();

    const {
        searchQuery,
        setSearchQuery,
        statusFilter,
        setStatusFilter,
        sortBy,
        setSortBy,
        filteredTrackers,
    } = useRankTrackerFilters(keywords);

    const handleAdd = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setAddError("");

        if (!newKeyword.trim() || !newUrl.trim()) {
            setAddError("Keyword and website URL are required.");
            return;
        }

        setShowAddModal(false);

        try {
            await createMutation.mutateAsync({
                keyword: newKeyword.trim(),
                url: newUrl.trim(),
            });

            setNewKeyword("");
            setNewUrl("");
        } catch (error) {
            setAddError(getErrorMessage(error));
            setShowAddModal(true);
        }
    };

    const handleRefresh = async (id: string) => {
        try {
            setRefreshing(id);
            await refreshMutation.mutateAsync(id);
        } catch (error) {
            alert(getErrorMessage(error));
        } finally {
            setRefreshing(null);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;

        try {
            setDeleting(deleteTarget);
            await deleteMutation.mutateAsync(deleteTarget);
            setDeleteTarget(null);
        } catch (error) {
            alert(getErrorMessage(error));
        } finally {
            setDeleting(null);
        }
    };

    const handleToggle = async (id: string) => {
        try {
            await toggleMutation.mutateAsync(id);
        } catch (error) {
            alert(getErrorMessage(error));
        }
    };

    const openAddModal = () => setShowAddModal(true);
    const closeAddModal = () => {
        setShowAddModal(false);
        setAddError("");
    };

    return (
        <div className="min-h-scree pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                <RankTrackerHeader onTrackKeyword={openAddModal} />

                <RankTrackerFilters
                    searchQuery={searchQuery}
                    statusFilter={statusFilter}
                    sortBy={sortBy}
                    onSearchQueryChange={setSearchQuery}
                    onStatusFilterChange={setStatusFilter}
                    onSortByChange={setSortBy}
                />

                {loading ? (
                    <div className="flex items-center justify-center py-30">
                        <div className="size-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : isError ? (
                    <div className="glass rounded-2xl p-12 text-center">
                        <AlertCircle
                            size={40}
                            className="mx-auto text-danger mb-4"
                        />
                        <h3 className="text-lg font-semibold text-foreground mb-2">
                            Failed to load keywords
                        </h3>
                        <p className="text-sm text-muted-foreground">
                            {getErrorMessage(error)}
                        </p>
                    </div>
                ) : filteredTrackers.length === 0 ? (
                    <RankTrackerEmpty onTrackKeyword={openAddModal} />
                ) : (
                    <RankTrackerList
                        trackers={filteredTrackers}
                        refreshingId={refreshing}
                        deletingId={deleting}
                        togglePending={toggleMutation.isPending}
                        onRefresh={handleRefresh}
                        onToggle={handleToggle}
                        onDelete={setDeleteTarget}
                    />
                )}
            </div>

            {showAddModal && (
                <AddKeywordModal
                    keyword={newKeyword}
                    url={newUrl}
                    error={addError}
                    isSubmitting={createMutation.isPending}
                    onKeywordChange={setNewKeyword}
                    onUrlChange={setNewUrl}
                    onClose={closeAddModal}
                    onSubmit={handleAdd}
                />
            )}

            {deleteTarget && (
                <DeleteKeywordModal
                    isDeleting={deleting === deleteTarget}
                    onClose={() => setDeleteTarget(null)}
                    onConfirm={handleDelete}
                />
            )}
        </div>
    );
}
