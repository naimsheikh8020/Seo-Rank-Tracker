import { ArrowLeft, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import type { AnalysisData } from "../../types/analysis.types";

// Displays the report URL and creation date.
export default function ReportHeader({
    analysis,
}: {
    analysis: Pick<AnalysisData, "url" | "createdAt">;
}) {
    return (
        <div className="mb-8">
            <Link
                to="/dashboard"
                className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
            >
                <ArrowLeft size={16} />
                Back to Dashboard
            </Link>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                    <h1 className="text-2xl font-medium text-foreground truncate">
                        {(() => {
                            try { return new URL(analysis.url).hostname; }
                            catch { return analysis.url; }
                        })()}
                    </h1>
                    <div className="flex items-center gap-3 mt-1">
                        <a
                            href={analysis.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-muted-foreground hover:text-primary truncate flex items-center gap-1 transition-colors"
                        >
                            {analysis.url}
                            <ExternalLink size={12} />
                        </a>
                        <span className="text-xs text-muted-foreground">
                            {new Date(analysis.createdAt).toLocaleDateString()} at{" "}
                            {new Date(analysis.createdAt).toLocaleTimeString()}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
