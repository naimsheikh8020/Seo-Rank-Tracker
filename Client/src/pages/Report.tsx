import { useState } from "react";
import { useParams } from "react-router-dom";
import ContentTab from "../components/report/ContentTab";
import IssuesTab from "../components/report/IssuesTab";
import MetaTab from "../components/report/MetaTab";
import OverviewTab from "../components/report/OverviewTab";
import PriorityActions from "../components/report/PriorityActions";
import ReportError from "../components/report/ReportError";
import ReportFailed from "../components/report/ReportFailed";
import ReportHeader from "../components/report/ReportHeader";
import ReportLoading from "../components/report/ReportLoading";
import ReportTabs from "../components/report/ReportTabs";
import ScoreHero from "../components/report/ScoreHero";
import { useGetAnalysis } from "../hooks/analysis/useGetAnalysis";
import type { AnalysisData } from "../types/analysis.types";

const tabs = [
    { id: "overview", label: "Overview" },
    { id: "meta", label: "Meta Tags" },
    { id: "content", label: "Content" },
    { id: "issues", label: "Issues" },
    { id: "priority", label: "Priority Actions" },
];

export default function Report() {
    const { id } = useParams<{ id: string }>();
    const { data, isLoading, isError, error } = useGetAnalysis(id!);
    const [activeTab, setActiveTab] = useState("overview");

    const analysis = data?.analysis as AnalysisData | undefined;

    if (isError && !analysis) {
        return (
            <ReportError
                message={
                    error instanceof Error && error.message
                        ? error.message
                        : "This analysis doesn't exist."
                }
            />
        );
    }

    if (isLoading || !analysis || analysis.status === "pending" || analysis.status === "processing") {
        return <ReportLoading isProcessing={analysis?.status === "processing"} />;
    }

    if (analysis.status === "failed") {
        return <ReportFailed />;
    }

    const criticalCount = analysis.issues.filter((issue) => issue.severity === "critical").length;
    const warningCount = analysis.issues.filter((issue) => issue.severity === "warning").length;
    const infoCount = analysis.issues.filter((issue) => issue.severity === "info").length;

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                <ReportHeader analysis={analysis} />
                <ScoreHero analysis={analysis} />

                <ReportTabs
                    tabs={tabs}
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    issueCount={analysis.issues.length}
                />
                <div key={activeTab}>
                    {activeTab === "overview" && (
                        <OverviewTab
                            analysis={analysis}
                            criticalCount={criticalCount}
                            warningCount={warningCount}
                            infoCount={infoCount}
                            onViewAllIssues={() => setActiveTab("issues")}
                        />
                    )}
                    {activeTab === "meta" && <MetaTab metaData={analysis.metaData} />}
                    {activeTab === "content" && <ContentTab analysis={analysis} />}
                    {activeTab === "issues" && (
                        <IssuesTab
                            issues={analysis.issues}
                            criticalCount={criticalCount}
                            warningCount={warningCount}
                            infoCount={infoCount}
                        />
                    )}
                    {activeTab === "priority" && (
                        <PriorityActions actions={analysis.priorityActions ?? []} />
                    )}
                </div>
            </div>
        </div>
    );
}