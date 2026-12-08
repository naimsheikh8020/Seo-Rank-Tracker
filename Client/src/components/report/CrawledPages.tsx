import { ExternalLink } from "lucide-react";
import type { AnalysisPage } from "../../types/analysis.types";

// Displays the pages included in a site-wide analysis.
export default function CrawledPages({ pages }: { pages: AnalysisPage[] }) {
    if (!pages.length) return null;

    return (
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">
                Pages Crawled ({pages.length})
            </h3>
            <div className="max-h-96 overflow-y-auto space-y-2">
                {pages.map((page) => (
                    <div
                        key={page.url}
                        className="flex items-center justify-between gap-4 p-3 bg-muted/30 border border-border rounded-xl"
                    >
                        <div className="min-w-0">
                            <a
                                href={page.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm font-medium text-foreground hover:text-primary transition-colors truncate flex items-center gap-1"
                            >
                                <span className="truncate">{page.title || page.url}</span>
                                <ExternalLink size={12} className="shrink-0" />
                            </a>
                            <p className="text-xs text-muted-foreground truncate mt-0.5">{page.url}</p>
                            {!page.success && page.errorMessage && (
                                <p className="text-xs text-danger mt-1">{page.errorMessage}</p>
                            )}
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                            page.success ? "bg-success/10 text-success" : "bg-danger/10 text-danger"
                        }`}>
                            {page.success ? page.statusCode : "Failed"}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}
