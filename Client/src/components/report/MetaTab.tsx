import { FileText } from "lucide-react";
import type { AnalysisData } from "../../types/analysis.types";

// Displays the report's metadata tags.
export default function MetaTab({
    metaData,
}: {
    metaData: AnalysisData["metaData"];
}) {
    return (
        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
                <FileText size={20} className="text-primary" />
                Meta Tags Analysis
            </h3>
            <div className="space-y-4">
                {[
                    { label: "Title", value: metaData.title, ideal: "50-60 characters", len: metaData.title.length },
                    { label: "Description", value: metaData.description, ideal: "150-160 characters", len: metaData.description.length },
                    { label: "Canonical URL", value: metaData.canonical },
                    { label: "Robots", value: metaData.robots },
                    { label: "Viewport", value: metaData.viewport },
                    { label: "Charset", value: metaData.charset },
                    { label: "OG Title", value: metaData.ogTitle },
                    { label: "OG Description", value: metaData.ogDescription },
                    { label: "OG Image", value: metaData.ogImage },
                    { label: "Twitter Card", value: metaData.twitterCard },
                ].map((meta) => (
                    <div key={meta.label} className="bg-muted/50 border border-border rounded-xl p-4">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-foreground">{meta.label}</span>
                            <div className="flex items-center gap-2">
                                {meta.len !== undefined && (
                                    <span className="text-xs text-muted-foreground">{meta.len} chars</span>
                                )}
                                {meta.value ? (
                                    <span className="w-2 h-2 rounded-full bg-success" />
                                ) : (
                                    <span className="w-2 h-2 rounded-full bg-danger" />
                                )}
                            </div>
                        </div>
                        {meta.value ? (
                            <p className="text-sm text-muted-foreground break-all">{meta.value}</p>
                        ) : (
                            <p className="text-sm text-danger/60 italic">Missing</p>
                        )}
                        {meta.ideal && <p className="text-[10px] text-gray-600 mt-1">Ideal: {meta.ideal}</p>}
                    </div>
                ))}
            </div>
        </div>
    );
}
