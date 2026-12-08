import type { AnalysisData } from "../../types/analysis.types";
import CrawledPages from "./CrawledPages";

type HeadingLevel = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

// Displays content metrics and heading hierarchy.
export default function ContentTab({
    analysis,
}: {
    analysis: Pick<AnalysisData, "wordCount" | "pageSize" | "loadTime" | "links" | "images" | "headings"> &
        Partial<Pick<AnalysisData, "pages">>;
}) {
    const headingLevels: HeadingLevel[] = ["h1", "h2", "h3", "h4", "h5", "h6"];

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-card border border-border rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Content Stats</h3>
                <div className="space-y-4">
                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                        <span className="text-sm text-muted-foreground">Word Count</span>
                        <span className="font-bold text-foreground">{analysis.wordCount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                        <span className="text-sm text-muted-foreground">Page Size</span>
                        <span className="font-bold text-foreground">{Math.round(analysis.pageSize / 1024)} KB</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                        <span className="text-sm text-muted-foreground">Load Time</span>
                        <span
                            className={`font-bold ${
                                analysis.loadTime < 3000
                                    ? "score-good"
                                    : analysis.loadTime < 5000
                                    ? "score-medium"
                                    : "score-poor"
                            }`}
                        >
                            {(analysis.loadTime / 1000).toFixed(2)}s
                        </span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                        <span className="text-sm text-muted-foreground">Total Links</span>
                        <span className="font-bold text-foreground">{analysis.links.total}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                        <span className="text-sm text-muted-foreground">Total Images</span>
                        <span className="font-bold text-foreground">{analysis.images.total}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                        <span className="text-sm text-muted-foreground">Total Headings</span>
                        <span className="font-bold text-foreground">
                            {analysis.headings.h1 +
                                analysis.headings.h2 +
                                analysis.headings.h3 +
                                analysis.headings.h4 +
                                analysis.headings.h5 +
                                analysis.headings.h6}
                        </span>
                    </div>
                </div>
            </div>

            <div className="bg-card border border-border rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Heading Hierarchy</h3>
                <div className="space-y-2">
                    {headingLevels.map((tag, i) => {
                        const count = analysis.headings[tag];
                        return (
                            <div
                                key={tag}
                                className="flex items-center gap-3 p-2.5 bg-muted/30 border border-border rounded-lg"
                                style={{ paddingLeft: `${i * 12 + 12}px` }}
                            >
                                <span className="text-xs font-mono font-bold text-primary uppercase">
                                    &lt;{tag}&gt;
                                </span>
                                <span className="text-sm text-muted-foreground flex-1">
                                    {count} {count === 1 ? "tag" : "tags"}
                                </span>
                                {tag === "h1" && (
                                    <span
                                        className={`text-xs px-2 py-0.5 rounded-full ${
                                            count === 1
                                                ? "score-bg-good text-success"
                                                : "score-bg-poor text-danger"
                                        }`}
                                    >
                                        {count === 1 ? "✓ Good" : count === 0 ? "✗ Missing" : "✗ Multiple"}
                                    </span>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
            <CrawledPages pages={analysis.pages ?? []} />
        </div>
    );
}
