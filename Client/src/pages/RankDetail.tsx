import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertCircle } from "lucide-react";

import CompetitorList from "../components/rank-detail/CompetitorList";
import RankDetailHeader from "../components/rank-detail/RankDetailHeader";
import RankDetailTabs, {
    type RankDetailTab,
} from "../components/rank-detail/RankDetailTabs";
import RankOverview from "../components/rank-detail/RankOverview";
import RankingHistory from "../components/rank-detail/RankingHistory";
import RankStats from "../components/rank-detail/RankStats";
import { useRankDetail } from "../hooks/rank-tracker/use-rank-detail";
import { useRefreshTracker } from "../hooks/rank-tracker/use-refresh-tracker";

export default function RankDetail() {
    const { id } = useParams();
    const {
        data: tracking,
        isLoading: loading,
        isError,
        error,
    } = useRankDetail(id ?? "");
    const refreshMutation = useRefreshTracker();
    const [activeTab, setActiveTab] = useState<RankDetailTab>("overview");

    const handleRefresh = async () => {
        if (!id || refreshMutation.isPending) return;

        try {
            await refreshMutation.mutateAsync(id);
        } catch (error) {
            console.error("Refresh ranking error:", error);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="size-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (isError || !tracking) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="text-center glass-strong rounded-2xl p-10">
                    <AlertCircle size={48} className="mx-auto text-danger mb-4" />
                    <h2 className="text-xl font-bold text-foreground mb-2">
                        Tracking Not Found
                    </h2>
                    <p className="text-sm text-muted-foreground mb-4">
                        {error instanceof Error
                            ? error.message
                            : "Unable to load tracking data."}
                    </p>
                    <Link
                        to="/rank-tracker"
                        className="bg-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground mt-4 inline-block"
                        style={{ color: "var(--background)" }}
                    >
                        Back to Rank Tracker
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                <RankDetailHeader
                    tracking={tracking}
                    isRefreshing={refreshMutation.isPending}
                    onRefresh={handleRefresh}
                />

                <RankStats tracking={tracking} />

                <RankDetailTabs
                    activeTab={activeTab}
                    competitorCount={tracking.competitors.length}
                    onTabChange={setActiveTab}
                />

                <div key={activeTab}>
                    {activeTab === "overview" && (
                        <RankOverview
                            tracking={tracking}
                            onViewCompetitors={() => setActiveTab("competitors")}
                        />
                    )}
                    {activeTab === "competitors" && (
                        <CompetitorList
                            variant="full"
                            competitors={tracking.competitors}
                            keyword={tracking.keyword}
                        />
                    )}
                    {activeTab === "history" && (
                        <RankingHistory rankHistory={tracking.rankHistory} />
                    )}
                </div>
            </div>
        </div>
    );
}
