
interface PriorityAction {
    action: string;
    estimatedScoreGain: number;
    affectedPages: string[];
}

interface PriorityActionsProps {
    actions: PriorityAction[];
}

export default function PriorityActions({ actions }: PriorityActionsProps) {
    if (!actions?.length) return null;

    return (
        <section className="mb-8">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h2 className="text-lg font-semibold text-foreground">
                        Priority actions
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        Recommended improvements to your website
                    </p>
                </div>

                <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-muted text-muted-foreground">
                    {actions.length} actions
                </span>
            </div>

            <div className="border border-border rounded-xl divide-y divide-border overflow-hidden">
                {actions.map((action, index) => (
                    <div
                        key={`${action.action}-${index}`}
                        className="flex items-start gap-4 p-4 hover:bg-muted/30 transition-colors"
                    >
                        <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-muted text-sm font-semibold text-muted-foreground shrink-0">
                            {index + 1}
                        </span>

                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-foreground">
                                {action.action}
                            </p>

                            <p className="text-xs text-muted-foreground mt-2">
                                {action.affectedPages.length}{" "}
                                {action.affectedPages.length === 1
                                    ? "page"
                                    : "pages"} affected
                            </p>
                        </div>

                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {action.affectedPages.length} pages
                        </span>
                    </div>
                ))}
            </div>
        </section>
    );
}
