import { ExternalLink, Users } from "lucide-react";
import type { Competitor } from "../../types/rank-tracker.types";

type CompetitorListProps =
    | {
          variant: "preview";
          competitors: Competitor[];
      }
    | {
          variant: "full";
          competitors: Competitor[];
          keyword: string;
      };

export default function CompetitorList(props: CompetitorListProps) {
    if (props.variant === "preview") {
        return (
            <div className="space-y-2">
                {props.competitors.slice(0, 3).map((competitor, index) => (
                    <div
                        key={index}
                        className="glass rounded-xl p-4 flex items-start gap-4"
                    >
                        <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
                                index === 0
                                    ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                                    : index === 1
                                      ? "bg-gray-400/15 text-gray-300 border border-gray-400/30"
                                      : "bg-orange-500/15 text-orange-400 border border-orange-500/30"
                            }`}
                        >
                            #{competitor.position}
                        </div>

                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">
                                {competitor.title || competitor.domain}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                                {competitor.domain}
                            </p>
                        </div>

                        <a
                            href={competitor.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-muted-foreground hover:text-primary shrink-0 transition-colors"
                        >
                            <ExternalLink size={14} />
                        </a>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="glass rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Users size={20} className="text-accent" />
                Competitors for {props.keyword}
            </h3>

            {props.competitors.length > 0 ? (
                <div className="space-y-3">
                    {props.competitors.map((competitor, index) => (
                        <div
                            key={index}
                            className="glass rounded-xl p-4 hover:bg-muted/50 transition-all"
                        >
                            <div className="flex items-start gap-4">
                                <div
                                    className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${
                                        competitor.position <= 3
                                            ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                            : competitor.position <= 10
                                              ? "bg-primary/15 text-primary border border-primary/30"
                                              : "bg-accent/15 text-accent border border-accent/30"
                                    }`}
                                >
                                    #{competitor.position}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-foreground">
                                        {competitor.title || "Untitled"}
                                    </p>
                                    <p className="text-xs text-primary mt-0.5">
                                        {competitor.domain}
                                    </p>
                                    {competitor.snippet && (
                                        <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">
                                            {competitor.snippet}
                                        </p>
                                    )}
                                </div>

                                <a
                                    href={competitor.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-all shrink-0"
                                >
                                    <ExternalLink size={16} />
                                </a>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-center py-12 text-muted-foreground">
                    <Users size={32} className="mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No competitor data available yet.</p>
                </div>
            )}
        </div>
    );
}
