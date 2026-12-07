import { AlertCircle, Heading, Image, Link2, Type } from "lucide-react";
import IssueCard from "../IssueCard";
import type { AnalysisData } from "../../types/analysis.types";

type HeadingLevel = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

// Displays the report overview cards.
export default function OverviewTab({
    analysis,
    criticalCount,
    warningCount,
    infoCount,
    onViewAllIssues,
}: {
    analysis: Pick<AnalysisData, "issues" | "links" | "images" | "headings" | "keywords">;
    criticalCount: number;
    warningCount: number;
    infoCount: number;
    onViewAllIssues: () => void;
}) {
    const headingLevels: HeadingLevel[] = ["h1", "h2", "h3", "h4", "h5", "h6"];

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-card border border-border rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <AlertCircle size={20} className="text-danger" />
                    Issues Summary
                </h3>
                <div className="grid grid-cols-3 gap-3">
                    <div className="severity-critical rounded-xl p-4 text-center">
                        <p className="text-2xl font-bold">{criticalCount}</p>
                        <p className="text-xs mt-1">Critical</p>
                    </div>
                    <div className="severity-warning rounded-xl p-4 text-center">
                        <p className="text-2xl font-bold">{warningCount}</p>
                        <p className="text-xs mt-1">Warnings</p>
                    </div>
                    <div className="severity-info rounded-xl p-4 text-center">
                        <p className="text-2xl font-bold">{infoCount}</p>
                        <p className="text-xs mt-1">Info</p>
                    </div>
                </div>

                {analysis.issues.length > 0 && (
                    <div className="mt-4 space-y-2">
                        {analysis.issues.slice(0, 3).map((issue, i) => (
                            <IssueCard key={i} issue={issue} />
                        ))}
                        {analysis.issues.length > 3 && (
                            <button
                                onClick={onViewAllIssues}
                                className="w-full text-center text-sm text-primary hover:underline py-2"
                            >
                                View all {analysis.issues.length} issues →
                            </button>
                        )}
                    </div>
                )}
            </div>

            <div className="space-y-6">
                <div className="bg-card border border-border rounded-2xl p-6">
                    <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                        <Link2 size={20} className="text-primary" />
                        Links Analysis
                    </h3>
                    <div className="grid grid-cols-3 gap-3">
                        <div className="glass rounded-xl p-4 text-center">
                            <p className="text-2xl font-bold text-primary">{analysis.links.internal}</p>
                            <p className="text-xs text-gray-500">Internal</p>
                        </div>
                        <div className="glass rounded-xl p-4 text-center">
                            <p className="text-2xl font-bold text-secondary">{analysis.links.external}</p>
                            <p className="text-xs text-gray-500">External</p>
                        </div>
                        <div className="glass rounded-xl p-4 text-center">
                            <p className="text-2xl font-bold text-accent">{analysis.links.total}</p>
                            <p className="text-xs text-gray-500">Total</p>
                        </div>
                    </div>
                </div>

                <div className="bg-card border border-border rounded-2xl p-6">
                    <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                        <Image size={20} className="text-accent" />
                        Images Audit
                    </h3>
                    <div className="grid grid-cols-3 gap-3">
                        <div className="glass rounded-xl p-4 text-center">
                            <p className="text-2xl font-bold">{analysis.images.total}</p>
                            <p className="text-xs text-gray-500">Total</p>
                        </div>
                        <div className="glass rounded-xl p-4 text-center">
                            <p className="text-2xl font-bold text-success">{analysis.images.withAlt}</p>
                            <p className="text-xs text-gray-500">With Alt</p>
                        </div>
                        <div className="glass rounded-xl p-4 text-center">
                            <p className={`text-2xl font-bold ${analysis.images.missingAlt > 0 ? "text-danger" : "text-success"}`}>
                                {analysis.images.missingAlt}
                            </p>
                            <p className="text-xs text-gray-500">Missing Alt</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-card border border-border rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <Heading size={20} className="text-secondary" />
                    Heading Structure
                </h3>
                <div className="space-y-2">
                    {headingLevels.map((tag) => {
                        const count = analysis.headings[tag];
                        const maxBar = Math.max(
                            analysis.headings.h1,
                            analysis.headings.h2,
                            analysis.headings.h3,
                            analysis.headings.h4,
                            analysis.headings.h5,
                            analysis.headings.h6,
                            1
                        );
                        return (
                            <div key={tag} className="flex items-center gap-3">
                                <span className="text-xs font-mono text-gray-400 w-6 uppercase">{tag}</span>
                                <div className="flex-1 h-6 rounded-lg bg-white/5 overflow-hidden">
                                    <div
                                        className="h-full rounded-lg gradient-bg transition-all"
                                        style={{
                                            width: `${(count / maxBar) * 100}%`,
                                            minWidth: count > 0 ? "20px" : "0",
                                        }}
                                    />
                                </div>
                                <span
                                    className={`text-sm font-bold w-6 text-right ${
                                        tag === "h1" && count !== 1 ? "text-danger" : ""
                                    }`}
                                >
                                    {count}
                                </span>
                            </div>
                        );
                    })}
                </div>
                {analysis.headings.h1Texts.length > 0 && (
                    <div className="mt-4 p-3 rounded-xl bg-white/3 border border-white/5">
                        <p className="text-xs text-gray-500 mb-1">H1 Text:</p>
                        {analysis.headings.h1Texts.map((text, i) => (
                            <p key={i} className="text-sm text-gray-300 truncate">
                                {text}
                            </p>
                        ))}
                    </div>
                )}
            </div>

            <div className="bg-card border border-border rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <Type size={20} className="text-warning" />
                    Top Keywords
                </h3>
                {analysis.keywords.length > 0 ? (
                    <div className="space-y-2">
                        {analysis.keywords.map((kw, i) => (
                            <div key={kw.word} className="flex items-center gap-3">
                                <span className="text-xs text-gray-500 w-4">{i + 1}</span>
                                <span className="flex-1 text-sm font-medium">{kw.word}</span>
                                <span className="text-xs text-gray-400">{kw.count}×</span>
                                <div className="w-16 h-1.5 rounded-full bg-white/5 overflow-hidden">
                                    <div
                                        className="h-full rounded-full bg-accent"
                                        style={{ width: `${Math.min(kw.density * 10, 100)}%` }}
                                    />
                                </div>
                                <span className="text-xs text-gray-500 w-12 text-right">{kw.density}%</span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-gray-500">No keyword data available.</p>
                )}
            </div>
        </div>
    );
}
