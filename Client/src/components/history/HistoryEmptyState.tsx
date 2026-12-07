import { Search } from "lucide-react";

// Displays the empty result or first-analysis state.
export default function HistoryEmptyState({ hasSearch }: { hasSearch: boolean }) {
    return (
        <div className="glass rounded-2xl p-12 text-center">
            <Search size={48} className="mx-auto text-muted-foreground mb-4 opacity-50" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
                {hasSearch ? "No matching analyses" : "No analyses yet"}
            </h3>
            <p className="text-sm text-muted-foreground">
                {hasSearch ? "Try a different search term." : "Run your first SEO analysis to see it here."}
            </p>
        </div>
    );
}
