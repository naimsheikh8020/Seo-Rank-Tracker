import { Clock, Globe, Search, Tag } from "lucide-react";
import ScoreGauge from "../ScoreGauge";
import type { AnalysisData } from "../../types/analysis.types";
import { getScoreBgClass, getScoreClass } from "../../utils/score";

// Displays the overall score, category scores, and quick stats.
export default function ScoreHero({
    analysis,
}: {
    analysis: Pick<AnalysisData, "overallScore" | "categories" | "loadTime" | "pageSize" | "wordCount">;
}) {
    return (
        <div
            className="bg-card border border-border rounded-2xl p-6 sm:p-8 mb-6"
            style={{ animationDelay: "100ms" }}
        >
            <div className="flex flex-col md:flex-row items-center gap-8">
                <ScoreGauge score={analysis.overallScore} size={160} strokeWidth={12} label="Overall Score" />

                <div className="flex-1 w-full">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {[
                            { label: "SEO", value: analysis.categories.seo, icon: <Search size={18} /> },
                            { label: "Performance", value: analysis.categories.performance, icon: <Clock size={18} /> },
                            { label: "Accessibility", value: analysis.categories.accessibility, icon: <Globe size={18} /> },
                            { label: "Best Practices", value: analysis.categories.bestPractices, icon: <Tag size={18} /> },
                        ].map((cat) => (
                            <div key={cat.label} className={`rounded-xl p-4 border text-center ${getScoreBgClass(cat.value)}`}>
                                <div className="flex items-center justify-center gap-1.5 mb-2 text-muted-foreground/80">
                                    {cat.icon}
                                    <span className="text-xs font-medium">{cat.label}</span>
                                </div>
                                <p className={`text-2xl font-bold ${getScoreClass(cat.value)}`}>{cat.value}</p>
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-3 gap-3 mt-4">
                        <div className="bg-muted/30 border border-border rounded-xl p-3 text-center">
                            <p className="text-lg font-bold text-primary">{analysis.loadTime}ms</p>
                            <p className="text-[10px] text-muted-foreground">Load Time</p>
                        </div>
                        <div className="bg-muted/30 border border-border rounded-xl p-3 text-center">
                            <p className="text-lg font-bold text-secondary">{Math.round(analysis.pageSize / 1024)}KB</p>
                            <p className="text-[10px] text-muted-foreground">Page Size</p>
                        </div>
                        <div className="bg-muted/30 border border-border rounded-xl p-3 text-center">
                            <p className="text-lg font-bold text-accent">{analysis.wordCount.toLocaleString()}</p>
                            <p className="text-[10px] text-muted-foreground">Words</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
