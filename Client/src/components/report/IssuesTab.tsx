import { AlertCircle } from "lucide-react";
import IssueCard from "../IssueCard";
import type { AnalysisData } from "../../types/analysis.types";

// Displays issue severity totals and issue cards.
export default function IssuesTab({
    issues,
    criticalCount,
    warningCount,
    infoCount,
}: {
    issues: AnalysisData["issues"];
    criticalCount: number;
    warningCount: number;
    infoCount: number;
}) {
    return (
        <div>
            {issues.length > 0 ? (
                <>
                    <div className="flex items-center gap-3 mb-4 flex-wrap">
                        <span className="text-sm text-muted-foreground">Filter:</span>
                        <span className="severity-critical px-2.5 py-1 rounded-full text-xs font-semibold">
                            {criticalCount} Critical
                        </span>
                        <span className="severity-warning px-2.5 py-1 rounded-full text-xs font-semibold">
                            {warningCount} Warnings
                        </span>
                        <span className="severity-info px-2.5 py-1 rounded-full text-xs font-semibold">
                            {infoCount} Info
                        </span>
                    </div>
                    <div className="space-y-3">
                        {issues.map((issue, i) => (
                            <IssueCard key={i} issue={issue} />
                        ))}
                    </div>
                </>
            ) : (
                <div className="bg-card border border-border rounded-2xl p-12 text-center">
                    <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
                        <AlertCircle size={32} className="text-success" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">No Issues Found!</h3>
                    <p className="text-sm text-muted-foreground">
                        Your website is following SEO best practices.
                    </p>
                </div>
            )}
        </div>
    );
}
